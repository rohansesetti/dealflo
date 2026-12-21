// Deal requests: what an investor is looking for, and which deals fit. Pure functions.
import type { Deal, DealRequest } from './db/types';
import { isOpen } from './domain';
import { money } from './format';

const words = (s: string) => s.toLowerCase().split(/[,;\n]+/).map((w) => w.trim()).filter((w) => w.length > 1).slice(0, 12);

/** Whether a deal fits a request, and the reasons it does. Only open deals ever fit. */
export function requestFit(r: DealRequest, d: Deal): { fits: boolean; why: string[] } {
  const why: string[] = [];
  if (!isOpen(d) || (d.private && !(d.invited ?? []).includes(r.userId))) return { fits: false, why };
  if (r.sectors.length) { if (!r.sectors.includes(d.sector)) return { fits: false, why }; why.push(d.sector); }
  if (r.stages.length) { if (!r.stages.includes(d.stage)) return { fits: false, why }; why.push(d.stage); }
  if (r.relief !== 'Any') { if (d.relief !== r.relief && d.relief !== 'SEIS/EIS') return { fits: false, why }; why.push(r.relief); }
  if (r.ticket && d.minTicket && d.minTicket > r.ticket) return { fits: false, why };
  if (r.ticket) why.push(`min ticket ${money(d.minTicket || 0)}`);
  if (r.maxValuation && d.valuation && d.valuation > r.maxValuation) return { fits: false, why };
  if (r.maxValuation && d.valuation) why.push(`valuation ${money(d.valuation)}`);
  const kw = words(r.keywords);
  if (kw.length) {
    const text = [d.company, d.tagline, d.sector, d.teaser, ...d.highlights].join(' ').toLowerCase();
    const hit = kw.filter((w) => text.includes(w));
    if (!hit.length) return { fits: false, why };
    why.push(...hit.map((w) => `“${w}”`));
  }
  return { fits: true, why };
}

export const matchesFor = (r: DealRequest, deals: Deal[]) => deals.filter((d) => requestFit(r, d).fits);

/** One line describing a request, for lists. */
export function describe(r: DealRequest): string {
  const bits = [r.sectors.length ? r.sectors.join(', ') : 'Any sector', r.stages.length ? r.stages.join(', ') : 'any stage'];
  if (r.relief !== 'Any') bits.push(r.relief);
  if (r.ticket) bits.push(`cheque up to ${money(r.ticket)}`);
  if (r.maxValuation) bits.push(`valuation under ${money(r.maxValuation)}`);
  if (r.keywords.trim()) bits.push(`“${r.keywords.trim().slice(0, 60)}”`);
  return bits.join(' · ');
}
