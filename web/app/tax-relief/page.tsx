import { permanentRedirect } from 'next/navigation';

// The calculator moved to the SEIS and EIS page. Links already sent in outreach emails keep working.
export default function TaxReliefPage() {
  permanentRedirect('/seis');
}
