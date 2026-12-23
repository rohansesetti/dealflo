import 'server-only';
import { db, nowIso, type User } from '@/lib/db';
import { open, seal, siteUrl } from './secret';

/*
 * Accounting software: Xero and QuickBooks, over OAuth 2.0. A founder connects once; each sync pulls the last
 * 12 months of income and costs into their Financials, and the cash position onto their account.
 *
 * Xero: apps created after 2 March 2026 only get granular scopes, and the full Profit and Loss report needs Xero's
 * App Partner Program, so we read the monthly Executive Summary (income, expenses, cash), which any app can.
 * Set XERO_CLIENT_ID / XERO_CLIENT_SECRET, and QBO_CLIENT_ID / QBO_CLIENT_SECRET (+ QBO_ENV=sandbox|production).
 * Redirect URIs to register: <site>/api/ledger/xero/callback and <site>/api/ledger/quickbooks/callback
 */
export type Provider = 'xero' | 'quickbooks';
type Tokens = { access: string; refresh: string };

const CFG = {
  xero: {
    id: () => process.env.XERO_CLIENT_ID, secret: () => process.env.XERO_CLIENT_SECRET,
    auth: 'https://login.xero.com/identity/connect/authorize', token: 'https://identity.xero.com/connect/token',
    scope: 'openid profile email offline_access accounting.reports.executivesummary.read accounting.settings.read',
  },
  quickbooks: {
    id: () => process.env.QBO_CLIENT_ID, secret: () => process.env.QBO_CLIENT_SECRET,
    auth: 'https://appcenter.intuit.com/connect/oauth2', token: 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer',
    scope: 'com.intuit.quickbooks.accounting',
  },
} as const;

export const configured = (p: Provider) => !!(CFG[p].id() && CFG[p].secret() && process.env.INTEGRATION_KEY);
const redirectUri = (p: Provider) => `${siteUrl()}/api/ledger/${p}/callback`;
const basic = (p: Provider) => 'Basic ' + Buffer.from(`${CFG[p].id()}:${CFG[p].secret()}`).toString('base64');

export function authorizeUrl(p: Provider, state: string) {
  const q = new URLSearchParams({ response_type: 'code', client_id: CFG[p].id()!, redirect_uri: redirectUri(p), scope: CFG[p].scope, state });
  return `${CFG[p].auth}?${q}`;
}

async function tokenCall(p: Provider, body: Record<string, string>) {
  const r = await fetch(CFG[p].token, { method: 'POST', headers: { Authorization: basic(p), 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body: new URLSearchParams(body) });
  const j = (await r.json()) as { access_token?: string; refresh_token?: string; expires_in?: number; error?: string };
  if (!r.ok || !j.access_token || !j.refresh_token) throw new Error(j.error || 'The accounting software refused the connection.');
  return { access: j.access_token, refresh: j.refresh_token, expiresAt: new Date(Date.now() + (j.expires_in ?? 1800) * 1000 - 60_000).toISOString() };
}

/** Finish the OAuth flow: swap the code for tokens, find the organisation, store it all (encrypted). */
export async function connect(p: Provider, userId: string, code: string, realmId?: string) {
  const t = await tokenCall(p, { grant_type: 'authorization_code', code, redirect_uri: redirectUri(p) });
  let tenantId = realmId ?? '', org = '';
  if (p === 'xero') {
    const r = await fetch('https://api.xero.com/connections', { headers: { Authorization: `Bearer ${t.access}` } });
    const list = (await r.json()) as { tenantId: string; tenantName: string; tenantType: string }[];
    const o = Array.isArray(list) ? list.find((x) => x.tenantType === 'ORGANISATION') : undefined;
    if (!o) throw new Error('No Xero organisation was shared.');
    tenantId = o.tenantId; org = o.tenantName;
  } else {
    if (!tenantId) throw new Error('QuickBooks did not say which company was connected.');
    const r = await fetch(`${qboBase()}/v3/company/${tenantId}/companyinfo/${tenantId}?minorversion=75`, { headers: { Authorization: `Bearer ${t.access}`, Accept: 'application/json' } });
    const j = (await r.json()) as { CompanyInfo?: { CompanyName?: string } };
    org = j.CompanyInfo?.CompanyName ?? 'QuickBooks company';
  }
  await db().patch('users', userId, { ledger: { provider: p, tenantId, org, token: seal(JSON.stringify({ access: t.access, refresh: t.refresh } satisfies Tokens)), expiresAt: t.expiresAt, connectedAt: nowIso() } });
}

const qboBase = () => (process.env.QBO_ENV === 'production' ? 'https://quickbooks.api.intuit.com' : 'https://sandbox-quickbooks.api.intuit.com');

/** A valid access token, refreshing (and re-storing the rotated refresh token) when needed. */
async function access(u: User): Promise<string> {
  const l = u.ledger!;
  const t = JSON.parse(open(l.token)) as Tokens;
  if (new Date(l.expiresAt).getTime() > Date.now()) return t.access;
  const n = await tokenCall(l.provider, { grant_type: 'refresh_token', refresh_token: t.refresh });
  await db().patch('users', u.id, { ledger: { ...l, token: seal(JSON.stringify({ access: n.access, refresh: n.refresh })), expiresAt: n.expiresAt } });
  return n.access;
}

const monthEnds = (n = 12) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - i); const e = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)); return e.toISOString().slice(0, 10); }).reverse();
const num = (v: unknown) => { const n = Number(String(v ?? '').replace(/[^0-9.-]/g, '')); return Number.isFinite(n) ? n : 0; };

type Month = { month: string; revenue: number; costs: number };
/** Xero Executive Summary for one month: "Income" and "Expenses" (Profitability section), "Cash" balances. */
async function xeroMonth(token: string, tenant: string, date: string) {
  const r = await fetch(`https://api.xero.com/api.xro/2.0/Reports/ExecutiveSummary?date=${date}`, { headers: { Authorization: `Bearer ${token}`, 'xero-tenant-id': tenant, Accept: 'application/json' } });
  if (!r.ok) throw new Error(`Xero returned ${r.status}.`);
  const j = (await r.json()) as { Reports?: { Rows?: { Rows?: { Cells?: { Value?: string }[] }[] }[] }[] };
  const rows = (j.Reports?.[0]?.Rows ?? []).flatMap((s) => s.Rows ?? []);
  const pick = (label: RegExp) => num(rows.find((x) => label.test(x.Cells?.[0]?.Value ?? ''))?.Cells?.[1]?.Value);
  return { income: pick(/^Income$/i), expenses: pick(/^Expenses$/i) + pick(/^Direct costs$/i), cash: pick(/^Closing bank balance$/i) || pick(/^Cash/i) };
}

/** QuickBooks Profit and Loss by month for the last 12 months: rows "Total Income" and "Total Expenses". */
async function qboMonths(token: string, realm: string, ends: string[]): Promise<Month[]> {
  const start = ends[0]!.slice(0, 8) + '01', end = ends[ends.length - 1]!;
  const r = await fetch(`${qboBase()}/v3/company/${realm}/reports/ProfitAndLoss?start_date=${start}&end_date=${end}&summarize_column_by=Month&minorversion=75`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
  if (!r.ok) throw new Error(`QuickBooks returned ${r.status}.`);
  type QRow = { Summary?: { ColData?: { value?: string }[] }; group?: string };
  const j = (await r.json()) as { Rows?: { Row?: QRow[] } };
  const rows = j.Rows?.Row ?? [];
  const grp = (g: RegExp) => rows.find((x) => g.test(x.group ?? ''))?.Summary?.ColData ?? [];
  const inc = grp(/^Income$/i), exp = grp(/^Expenses$/i), cogs = grp(/^COGS$/i);
  return ends.map((m, i) => ({ month: m.slice(0, 8) + '01', revenue: num(inc[i + 1]?.value), costs: num(exp[i + 1]?.value) + num(cogs[i + 1]?.value) }));
}

/** Pull the last 12 months into the founder's Financials (one record per month, replaced on each sync). */
export async function sync(userId: string) {
  const u = await db().get('users', userId);
  if (!u?.ledger) throw new Error('Connect your accounting software first.');
  const token = await access(u), ends = monthEnds();
  let months: Month[] = [], cash: number | undefined;
  if (u.ledger.provider === 'xero') {
    for (const e of ends) { const m = await xeroMonth(token, u.ledger.tenantId, e); months.push({ month: e.slice(0, 8) + '01', revenue: m.income, costs: m.expenses }); cash = m.cash; }
  } else months = await qboMonths(token, u.ledger.tenantId, ends);
  const now = nowIso(), src = u.ledger.provider === 'xero' ? 'Xero' : 'QuickBooks';
  for (const m of months) {
    const id = `fin_${u.id}_${m.month.slice(0, 7)}`;
    const old = await db().get('records', id);
    await db().put('records', { id, module: 'financials', userId: u.id, data: { ...(old?.data ?? {}), month: m.month, revenue: Math.round(m.revenue), costs: Math.round(m.costs), note: (old?.data.note as string) || `From ${src}` }, createdAt: old?.createdAt ?? now, updatedAt: now });
  }
  const fresh = (await db().get('users', userId))!;
  await db().patch('users', userId, { ledger: { ...fresh.ledger!, syncedAt: now, cash } });
  return months.length;
}
