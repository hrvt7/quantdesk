const RULES: Record<string, [string, string][]> = {
  ai2k: [["Kockázat", "legfeljebb 2% kötésenként (kb. 40 €), fél méretnél 1%"], ["Mi jelez", "a nyilvános számla öt aranyszabálya: Zászló, Teknős 55, Korai sávbelépés, Napi sávkitörés, NY nyitási sáv; a két saját szabály (HRVT Lépcső, HRVT Második esély) csak második vélemény"], ["Ki dönt", "az AI: teljes, fél vagy kihagyja, a rögzített döntési rend szerint; hiányos érveléssel nem nyithat"], ["Kiszállás", "a szabály saját stopja és célja"], ["Fékek", "egyszerre egy kötés; 2 vesztes vagy −4% után aznap, −8% után hétfőig nincs új; 1500 € alatt megáll"], ["Mikor", "új kötés 8 és 22 óra között, nagy adat körül nem"]],
  eur500x: [["Kockázat", "2% kötésenként, kripto max. 2×, arany max. 20× tőkeáttétel"], ["Méret", "csak érvényes brókeri méret, egy kötés legfeljebb a számla 30%-át köti le"], ["Mit köt", "az öt jelöltet: arany napi sávkitörés (15p), arany nyitási sáv (15p), arany zászló (1ó), BTC dupla csúcs és alj (15p), QQQ nyitási sáv (15p)"], ["Kiszállás", "¼ 0,7R-nél (stop belépőre), ⅜ 2R-nél, ⅜ 3R-nél; a QQQ egyben 2R-nél"], ["Napi leállás", "−3R vagy 3 egymás utáni vesztes után aznap nincs új kötés"]],
  eur500: [["Kockázat", "0,5% kötésenként"], ["Méret", "csak érvényes brókeri méret, egy kötés legfeljebb a számla 30%-át köti le"], ["Mit köt", "minden rendszert, hogy kis számlán is mérjük"], ["Mikor", "új kötés 8 és 22 óra között, Bitcoin bármikor"], ["Kiszállás", "egy célár vagy stop"]],
  alpaca: [["Kockázat", "0,7% kötésenként, egy kötés legfeljebb 50 000 $"], ["Mit köt", "a QQQ nyitási sáv kitörését (15p), és próbára öt 1 órás szabályt, amelyek nem bizonyítottak: NVDA zászló, belső gyertya, MACD-kereszt; QQQ Teknős 55, belső gyertya. Piaconként egy kötés"], ["Hogyan", "egy cél és egy stop; a nyitási sáv legkésőbb a New York-i tőzsdezáráskor zár, az 1 órásak több napig is nyitva maradhatnak; az arany itt csak ETF-fel, amerikai időben menne, ott a jelöltek nem bizonyítottak"], ["Napi leállás", "−3R vagy 3 egymás utáni vesztes után aznap nincs új kötés"]],
};

/** Rules of the account (its figures and trades are in Performance and Trades). */
export default function Eur500({ account }: { account: string }) {
  return (
    <section className="panel" aria-label="Szabályok">
      <div className="ph"><h2>A számla szabályai</h2></div>
      <dl className="rl">{(RULES[account] ?? []).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
  );
}
