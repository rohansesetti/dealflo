import { requireAdmin } from '@/lib/admin';
import { PageHeader } from '@/components/ui';
import { PartnershipCalc } from '@/components/calc/PartnershipCalc';
import { AdminTabs } from '../ui';

export default async function SeedLegalsModel() {
  await requireAdmin();
  return (
    <>
      <PageHeader icon="coins" title="SeedLegals partnership" sub="What the partnership could bring SeedLegals and Dealflo: founder packages, transaction fees and carry. Team only: it shows Dealflo’s own fees." />
      <AdminTabs at="/admin/seedlegals" />
      <PartnershipCalc />
    </>
  );
}
