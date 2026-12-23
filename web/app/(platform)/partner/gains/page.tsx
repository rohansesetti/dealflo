import { requirePartnerTool } from '@/lib/partners';
import { today } from '@/lib/format';
import { PageHeader } from '@/components/ui';
import { GainsFinder } from '@/components/GainsFinder';

export default async function Gains() {
  await requirePartnerTool('/partner/gains', true);
  return (
    <>
      <PageHeader icon="search" title="Gains finder" sub="Find the clients who can still use a capital gain: deferred into EIS for up to three years, or partly exempt through SEIS reinvestment relief." />
      <GainsFinder todayIso={today()} />
    </>
  );
}
