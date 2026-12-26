// The opening animation: the diamond lands, the name appears and folds back into it, then you fly through into the site.
// Plays once per visit, on the homepage or the member area, never on guides or info pages. A tap or any key skips it.
// Skipped for anyone who asks their device for less motion. Without JavaScript it never shows, so it can't block the page.

const SECONDS = 2.3; // keep in step with the splash animations in globals.css
const START = `(function(){try{var h=document.documentElement;if(sessionStorage.getItem('dealflo-intro')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;sessionStorage.setItem('dealflo-intro','1');h.dataset.intro='on';var end=function(){delete h.dataset.intro;removeEventListener('pointerdown',end);removeEventListener('keydown',end)};addEventListener('pointerdown',end);addEventListener('keydown',end);setTimeout(end,${SECONDS * 1000})}catch(e){}})()`;

export function Splash() {
  return (
    <>
      <div className="splash" aria-hidden="true"><i /><b>{[...'Dealflo'].map((c, n) => <span key={n} style={{ animationDelay: `${0.4 + n * 0.04}s` }}>{c}</span>)}</b></div>
      <script dangerouslySetInnerHTML={{ __html: START }} />
    </>
  );
}
