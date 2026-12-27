/** The wordmark: HRVT in the same thin line as the menu icons, TRADING set to exactly the same width under it. */
export default function Brand() {
  return <svg className="br" viewBox="0 0 80 42" role="img" aria-label="HRVT Trading">
    <path d="M2 2V24M16.5 2V24M2 13H16.5M25.5 24V2H33.5A6 6 0 0 1 33.5 14H25.5M33 14L40 24M62 2H78M70 2V24" />
    <path className="v" d="M43 2L51.5 24L60 2" />
    <text x="1" y="40" textLength="78" lengthAdjust="spacing">TRADING</text>
  </svg>;
}
