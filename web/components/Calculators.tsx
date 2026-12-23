'use client';
import { useState } from 'react';
import { TaxCalculator } from './TaxCalculator';
import { DealmakerCalculator } from './DealmakerCalculator';

const TABS = [['tax', 'SEIS and EIS tax relief'], ['earn', 'Dealmaker earnings']] as const;

/** The two homepage calculators, one at a time, switched by a segmented control. */
export function Calculators() {
  const [tab, setTab] = useState<'tax' | 'earn'>('tax');
  return (
    <div className="M-calcs">
      <div className="M-seg" role="tablist" aria-label="Calculators">
        {TABS.map(([k, l]) => (
          <button key={k} type="button" role="tab" id={`calc-${k}`} aria-selected={tab === k} aria-controls={`calcp-${k}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      <div role="tabpanel" id={`calcp-${tab}`} aria-labelledby={`calc-${tab}`}>
        {tab === 'tax' ? <TaxCalculator /> : <DealmakerCalculator />}
      </div>
    </div>
  );
}
