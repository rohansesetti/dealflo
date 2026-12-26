import type { Metadata } from 'next';
import { PublicFooter, PublicHeader } from '@/components/PublicFrame';

export const metadata: Metadata = { title: 'Risk summary · Dealflo', description: 'The key risks of investing in early-stage companies.' };

// The FCA's risk summary for non-readily realisable securities (COBS 4 Annex 1), in its required order.
export default function Risk() {
  return (
    <div className="H">
      <PublicHeader />
      <main className="H-w" style={{ padding: '64px max(4vw,20px) 96px', maxWidth: 820 }}>
        <h1 className="H-d3">Risk summary</h1>
        <p className="H-lede" style={{ margin: '18px 0 30px' }}>Estimated reading time: 2 minutes. Due to the potential for losses, the Financial Conduct Authority (FCA) considers this investment to be high risk.</p>
        <div className="prose" style={{ lineHeight: 1.65 }}>
          <h2>What are the key risks?</h2>
          <h3>1. You could lose all the money you invest</h3>
          <ul><li>Most investments are shares in start-up businesses. Investors in these shares often lose 100% of the money they invested, as most start-ups fail.</li></ul>
          <h3>2. You are unlikely to be protected if something goes wrong</h3>
          <ul><li>Protection from the Financial Services Compensation Scheme (FSCS), in relation to claims against failed regulated firms, does not cover poor investment performance. Try the <a href="https://www.fscs.org.uk/check/investment-protection-checker/" rel="noopener noreferrer">FSCS investment protection checker</a>.</li>
            <li>Protection from the Financial Ombudsman Service (FOS) does not cover poor investment performance. If you have a complaint against an FCA-regulated firm, FOS may be able to consider it. <a href="https://www.financial-ombudsman.org.uk/consumers" rel="noopener noreferrer">Learn more about FOS protection</a>.</li></ul>
          <h3>3. You won’t get your money back quickly</h3>
          <ul><li>Even if the business you invest in is successful, it will likely take several years to get your money back. You are unlikely to be able to sell your investment early.</li>
            <li>The most likely way to get your money back is if the business is bought by another business or lists its shares on an exchange. These events are not common.</li>
            <li>If you are investing in a start-up business, you should not expect to get your money back through dividends. Start-up businesses rarely pay these.</li></ul>
          <h3>4. Don’t put all your eggs in one basket</h3>
          <ul><li>Putting all your money into a single business or type of investment is risky. Spreading your money across different investments makes you less dependent on any one to do well.</li>
            <li>A good rule of thumb is not to invest more than 10% of your money in high-risk investments. <a href="https://www.fca.org.uk/investsmart/5-questions-ask-you-invest" rel="noopener noreferrer">Read the FCA’s five questions to ask before you invest</a>.</li></ul>
          <h3>5. The value of your investment can be reduced</h3>
          <ul><li>The percentage of the business that you own will decrease if the business issues more shares. This could mean that the value of your investment reduces, depending on how much the business grows. Most start-up businesses issue multiple rounds of shares.</li>
            <li>These new shares could have additional rights that your shares don’t have, such as the right to receive a fixed dividend, which could further reduce your chances of getting a return on your investment.</li></ul>
          <p>If you are interested in learning more about how to protect yourself, visit the <a href="https://www.fca.org.uk/investsmart" rel="noopener noreferrer">FCA’s website</a>.</p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
