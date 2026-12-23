'use client';
import { useState } from 'react';
import { partnership } from '@/lib/calcs';
import { Num, Shell, Tiles, gbp } from './parts';

/** Team only: what the SeedLegals partnership brings each side. Defaults are the agreed terms: 10% of packages and 10% of carry. */
export function PartnershipCalc() {
  const [v, setV] = useState({ founders: 40, readyPct: 50, listingPct: 30, readyPrice: 1495, listingPrice: 495, slPackagePct: 10, capital: 5_000_000, feePct: 5, spvPct: 1.5, slFeePct: 0, multiple: 3, carryPct: 20, slCarryPct: 10 });
  const set = (k: keyof typeof v) => (n: number) => setV((x) => ({ ...x, [k]: n }));
  const r = partnership(v);
  return (
    <Shell note="Team only: this page shows Dealflo’s own fees and revenue. For discussion, not a forecast. Assumes every founder and all capital here came through SeedLegals. Carry depends on each deal’s waterfall and is only paid on realised gains. Excludes VAT, tax and running costs. Terms are subject to agreement and regulatory review."
      inputs={<>
        <section className="card col"><h2 className="s">Founders SeedLegals refers</h2><div className="form">
          <Num label="Founders referred" value={v.founders} onChange={set('founders')} kind="n" />
          <Num label="Buy investor ready" value={v.readyPct} onChange={set('readyPct')} kind="pct" />
          <Num label="Buy listing only" value={v.listingPct} onChange={set('listingPct')} kind="pct" help="The rest join the free waitlist." />
          <Num label="Investor ready price" value={v.readyPrice} onChange={set('readyPrice')} />
          <Num label="Listing price" value={v.listingPrice} onChange={set('listingPrice')} />
          <Num label="SeedLegals’ share of package fees" value={v.slPackagePct} onChange={set('slPackagePct')} kind="pct" help="Agreed: 10%." />
        </div></section>
        <section className="card col"><h2 className="s">Capital raised</h2><div className="form">
          <Num label="Investor capital through Dealflo" value={v.capital} onChange={set('capital')} />
          <Num label="Dealflo transaction fee" value={v.feePct} onChange={set('feePct')} kind="pct" />
          <Num label="SPV and syndicate costs" value={v.spvPct} onChange={set('spvPct')} kind="pct" />
          <Num label="SeedLegals’ share of the fee after costs" value={v.slFeePct} onChange={set('slFeePct')} kind="pct" help="Not in the agreed terms: 0% unless you add it." />
        </div></section>
        <section className="card col"><h2 className="s">Exits</h2><div className="form">
          <Num label="Exit value, times capital" value={v.multiple} onChange={set('multiple')} kind="x" />
          <Num label="Carry on gains" value={v.carryPct} onChange={set('carryPct')} kind="pct" />
          <Num label="SeedLegals’ share of Dealflo’s carry" value={v.slCarryPct} onChange={set('slCarryPct')} kind="pct" help="Agreed: 10%." />
        </div></section>
      </>}
      results={<>
        <span className="note">SeedLegals could earn</span><b className="rp-big">{gbp(r.slTotal)}</b>
        <Tiles items={[['Now, from packages', gbp(r.slPackages), `${r.ready} investor ready, ${r.listing} listing, ${r.waitlist} waitlist`], ['Now, from fees', gbp(r.slFee)], [`At exit (${v.multiple}×), from carry`, gbp(r.slCarry), 'only if gains are realised'], ['Dealflo keeps now', gbp(r.dealfloUpfront), 'packages and fees after costs'], ['Dealflo carry at exit', gbp(r.dealfloCarry)], ['Reaches founders', gbp(r.capitalToFounders), 'investors pay costs on top']]} />
      </>}
      below={<section className="card col"><h2 className="s">Carry at different exits</h2>
        <table className="tbl"><thead><tr><th>Exit</th><th className="n">Gains</th><th className="n">Total carry</th><th className="n">SeedLegals</th><th className="n">Dealflo</th></tr></thead>
          <tbody>{r.sensitivity.map((s) => <tr key={s.m} className={s.m === v.multiple ? 'on' : undefined}><td>{s.m}×</td><td className="n">{gbp(s.gains)}</td><td className="n">{gbp(s.carry)}</td><td className="n">{gbp(s.sl)}</td><td className="n">{gbp(s.dealflo)}</td></tr>)}</tbody></table></section>} />
  );
}
