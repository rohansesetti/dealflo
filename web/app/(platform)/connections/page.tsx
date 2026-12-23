import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { configured } from '@/lib/integrations/ledger';
import { ago, gbp } from '@/lib/format';
import { Back, Card, Chip, Flash, PageHeader } from '@/components/ui';
import { disconnectLedger, syncLedger } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
const APPS = [['xero', 'Xero'], ['quickbooks', 'QuickBooks']] as const;

export default async function Connections({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['founder']);
  const sp = await searchParams;
  const l = me.ledger;
  return (
    <>
      <PageHeader icon="link" title="Accounting software" sub="Connect Xero or QuickBooks and your monthly income and costs flow into Financials, your data room and your Investor Ready™ score. Read-only: Dealflo never changes your books." />
      <Flash sp={sp} />
      {l ? (
        <Card title={`Connected to ${l.provider === 'xero' ? 'Xero' : 'QuickBooks'}`} aside={<Chip tone="ok">Connected</Chip>}>
          <div className="kv">
            <div><span>Organisation</span><b>{l.org}</b></div>
            <div><span>Last sync</span><b>{l.syncedAt ? ago(l.syncedAt) : 'Not yet'}</b></div>
            {l.cash != null && <div><span>Cash at bank</span><b>{gbp(l.cash)}</b></div>}
          </div>
          <div className="row">
            <form action={syncLedger}><Back to="/connections" /><button className="btn sm">Sync now</button></form>
            <Link className="btn sm o" href="/t/financials">See Financials</Link>
            <form action={disconnectLedger}><Back to="/connections" /><button className="btn sm o">Disconnect</button></form>
          </div>
        </Card>
      ) : (
        <div className="grid">
          {APPS.map(([id, name]) => (
            <div key={id} className="card col">
              <h2 className="s">{name}</h2>
              <p className="note" style={{ margin: 0 }}>Pulls the last 12 months of income and costs, and your bank balance{id === 'quickbooks' ? ' where available' : ''}.</p>
              {configured(id) ? <a className="btn" href={`/api/ledger/${id}/connect`} style={{ alignSelf: 'flex-start' }}>Connect {name}</a> : <p className="note" style={{ margin: 0 }}><b>Coming soon.</b> The team is finishing the {name} set-up.</p>}
            </div>
          ))}
        </div>
      )}
      <p className="note" style={{ margin: 0 }}>You can disconnect at any time. Your figures stay in Financials until you delete them.</p>
    </>
  );
}
