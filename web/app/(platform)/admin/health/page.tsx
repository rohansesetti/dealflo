import { requireAdmin, siteSettings } from '@/lib/admin';
import { db } from '@/lib/db';
import { ago } from '@/lib/format';
import { Back, Card, Chip, Flash, Hidden, PageHeader, Stats, Table } from '@/components/ui';
import { resolveErrors, runRemindersNow, saveSettings } from '../actions';
import { AdminTabs, checklist } from '../ui';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Health({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const [errors, outbox, site] = await Promise.all([db().list('errors'), db().list('outbox'), siteSettings()]);
  const open = errors.filter((e) => !e.resolved).sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  const week = new Date(Date.now() - 7 * 86400_000).toISOString();
  const recent = outbox.filter((m) => m.createdAt >= week);
  const mailFilter = sp.mail === 'failed' ? 'failed' : 'all';
  const mails = outbox.filter((m) => mailFilter === 'all' || m.status === 'failed').sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 60);
  const lastRun = outbox.filter((m) => m.kind === 'daily summary').sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const checks = checklist();
  const back = '/admin/health';
  return (
    <>
      <PageHeader icon="pulse" title="Site health" sub="Errors, email delivery, reminder emails and the site-wide switches." />
      <AdminTabs at="/admin/health" />
      <Flash sp={sp} />
      <Stats items={[['Errors to look at', String(open.length), open.length ? 'bad' : 'ok'], ['Emails this week', String(recent.length)], ['Failed', String(recent.filter((m) => m.status === 'failed').length), recent.some((m) => m.status === 'failed') ? 'bad' : ''], ['Not sent (no email key)', String(recent.filter((m) => m.status === 'not sent').length), recent.some((m) => m.status === 'not sent') ? 'gold' : '']]} />

      <Card title="Errors" aside={open.length > 1 && <form action={resolveErrors}><Back to={back} /><Hidden name="id" value="all" /><button className="btn xs o">Mark all fixed</button></form>}>
        <p className="note" style={{ margin: 0 }}>Each problem shows once, with how often it happened. Admins get one email when a new error appears, and again only if it comes back after being marked fixed. Send the message and page to your developer.</p>
        <Table head={['Error', 'Page', '#Times', 'Last seen', '']} empty="No errors. Good." rows={open.map((e) => [<span key="m"><b>{e.message.slice(0, 160)}</b><br /><span className="note">{e.kind}{e.digest ? ` · reference ${e.digest}` : ''} · first seen {ago(e.firstAt)}</span></span>, <code key="p">{e.path}</code>, e.count, ago(e.lastAt), <form key="f" action={resolveErrors}><Back to={back} /><Hidden name="id" value={e.id} /><button className="btn xs o">Fixed</button></form>])} />
      </Card>

      <Card title="Email" id="email" aside={<nav className="row"><a className={`btn xs ${mailFilter === 'all' ? '' : 'o'}`} href="/admin/health#email">All</a><a className={`btn xs ${mailFilter === 'failed' ? '' : 'o'}`} href="/admin/health?mail=failed#email">Failed</a></nav>}>
        {!process.env.RESEND_API_KEY && <p className="flash bad" style={{ margin: 0 }}>Email isn’t switched on: nothing is being sent. Add RESEND_API_KEY and EMAIL_FROM on the server.</p>}
        <Table head={['When', 'To', 'Email', 'Result']} empty="No emails yet." rows={mails.map((m) => [ago(m.createdAt), m.to, <span key="s">{m.subject}<br /><span className="note">{m.kind}</span></span>, m.status === 'sent' ? <Chip key="c" tone="ok">Sent</Chip> : m.status === 'failed' ? <span key="c"><Chip tone="bad">Failed</Chip><br /><span className="note">{m.error}</span></span> : <Chip key="c" tone="gold">Not sent</Chip>])} />
        <p className="note" style={{ margin: 0 }}>We keep who each email went to and its subject, never its text, because some contain sign-in links.</p>
      </Card>

      <div className="split">
        <Card title="Reminder emails">
          <p style={{ margin: 0 }}>Each morning the site emails: investors whose 24-hour wait is over, investors who signed up two days ago and haven’t finished setting up, people who haven’t confirmed their email, and a summary to admins. Each reminder goes to a person once.</p>
          <p className="note" style={{ margin: 0 }}>{lastRun ? `Last daily summary: ${ago(lastRun.createdAt)}.` : 'The scheduled job hasn’t run yet.'}</p>
          <form action={runRemindersNow}><Back to={back} /><button className="btn sm o">Send due reminders now</button></form>
        </Card>
        <Card title="Site switches" id="settings">
          <form action={saveSettings} className="form" style={{ gridTemplateColumns: '1fr' }}><Back to={back} />
            <label className="f">Notice at the top of every member page<input name="banner" maxLength={240} defaultValue={site.banner ?? ''} placeholder="e.g. Deal rooms are closed for maintenance until 6pm" /></label>
            <label className="f">Style<select name="bannerTone" defaultValue={site.bannerTone ?? 'info'}><option value="info">Information</option><option value="warn">Warning</option></select></label>
            <label className="check"><input type="checkbox" name="signupsPaused" defaultChecked={!!site.signupsPaused} /><span>Pause new sign-ups (team emails can still join)</span></label>
            <button className="btn sm">Save</button>
          </form>
        </Card>
      </div>

      <Card title="Server settings"><Table head={['Setting', 'Status', 'What to add']} rows={checks.map((c) => [<b key="l">{c.label}</b>, c.ok ? <Chip key="s" tone="ok">In place</Chip> : <Chip key="s" tone={c.need ? 'bad' : ''}>{c.need ? 'Needed for launch' : 'Optional'}</Chip>, <span key="h" className="note">{c.how}</span>])} /></Card>
    </>
  );
}
