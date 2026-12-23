// The public account (Dec 23, Ádám): one clean virtual account from 100 000 €, shown on /elo and on the live stream.
// Rules were written down before the first trade: research/2026-12-23/show-account/RULES.md. Trades are never deleted and the account is never reset.
export const SHOW_ID = "elo", SHOW_EUR = 100_000, SHOW_RISK = 0.01;
export type ShowRule = { key: string; strategy: string; symbol: string; tf: string; name: string; how: string; bt: [number, number] };
/** In order of priority when two signal in the same minute. bt: [trades, average R after costs]. */
export const SHOW_RULES: ShowRule[] = [
  { key: "flag:GOLD:1h", strategy: "flag", symbol: "GOLD", tf: "1h", name: "Zászló", how: "Erős lökés után az ár szűk sávban pihen. Ha a lökés irányába tör ki, vele megy.", bt: [145, 0.32] },
  { key: "turtle55:GOLD:1h", strategy: "turtle55", symbol: "GOLD", tf: "1h", name: "Teknős 55", how: "55 gyertya óta a legmagasabb vagy a legalacsonyabb záró: beszáll a kitörés irányába.", bt: [474, 0.093] },
  { key: "early_range:GOLD:15m", strategy: "early_range", symbol: "GOLD", tf: "15m", name: "Korai sávbelépés", how: "Reggel az éjszakai sáv széléhez közeledve lép be, ha négy trendből legalább három mellette áll.", bt: [645, 0.132] },
  { key: "day_range:GOLD:15m", strategy: "day_range", symbol: "GOLD", tf: "15m", name: "Napi sávkitörés", how: "Az éjszakai sáv első kitörése a trend irányába. Este kilenckor mindenképp zár.", bt: [581, 0.109] },
  { key: "orb:GOLD:15m", strategy: "orb", symbol: "GOLD", tf: "15m", name: "New York-i nyitás", how: "A New York-i nyitás első fél órájának sávjából tör ki, a trend irányába.", bt: [556, 0.103] },
  { key: "orb_ny:QQQ:15m", strategy: "orb_ny", symbol: "QQQ", tf: "15m", name: "Tőzsdenyitás, Nasdaq", how: "A tőzsde első 15 percének sávjából tör ki a napi trend irányába. Zárásig mindenképp kiszáll.", bt: [601, 0.115] },
];
export const ruleOf = (t: { strategy: string; symbol: string; timeframe: string }) => SHOW_RULES.find((r) => r.strategy === t.strategy && r.symbol === t.symbol && r.tf === t.timeframe);

/** Daily stop: −3R in total or three losses in a row since midnight in Vienna. */
export function dayStopped(rs: number[]) { let s = 0; for (const r of rs) s = r < 0 ? s + 1 : 0; return s >= 3 || rs.reduce((a, b) => a + b, 0) <= -3; }

type Sig = { strategy: unknown; symbol: unknown; timeframe: unknown };
/** Which of this minute's signals the account takes: listed rules only, one position per market. */
export function pickShow<T extends Sig>(signals: T[], held: Iterable<string>, blocked: (symbol: string) => boolean): T[] {
  const busy = new Set(held), out: T[] = [];
  for (const r of SHOW_RULES) for (const s of signals) {
    if (s.strategy !== r.strategy || s.symbol !== r.symbol || s.timeframe !== r.tf || busy.has(r.symbol) || blocked(r.symbol)) continue;
    busy.add(r.symbol); out.push(s);
  }
  return out;
}

export type ShowTrade = { id: string; strategy: string; symbol: string; timeframe: string; side: "buy" | "sell"; qty: number; entry: number; stop: number; target: number; opened_at: string; closed_at: string | null; exit: number | null; pnl: number | null; r: number | null; exit_reason: string | null; upnl: number | null };
/** Money is in euro; fx is the fixed USD per euro the account was opened with. */
export type ShowData = { started: string; fx: number; balance: number; trades: ShowTrade[]; notes: ShowNote[]; ai: { judged: number; changed: number; r: number }; lessons: string[] };
export type ShowNote = { id: string; ts: string; kind: "gondolat" | "döntés" | "tanulság"; symbol: string | null; side: string | null; title: string; body: string; weight: number | null; rule: string | null; src: { url: string; title: string }[] };
export type Stat = { n: number; wins: number; pnl: number; avgR: number };
export function stat(tr: ShowTrade[]): Stat { const c = tr.filter((t) => t.closed_at), n = c.length; return { n, wins: c.filter((t) => Number(t.pnl) > 0).length, pnl: c.reduce((a, t) => a + Number(t.pnl), 0), avgR: n ? c.reduce((a, t) => a + Number(t.r), 0) / n : 0 }; }
/** Result of an open trade at a price, in euro, before the closing costs. */
export const openPnl = (t: ShowTrade, px: number, fx: number) => ((t.side === "buy" ? 1 : -1) * (px - t.entry) * t.qty) / fx;
/** Why a trade ended, in a sentence. */
export function reason(t: ShowTrade) {
  const w = String(t.exit_reason ?? "");
  if (w.startsWith("stop")) return t.side === "buy" ? "Az ár visszafordult lefelé, és elérte a stopot." : "Az ár visszafordult felfelé, és elérte a stopot.";
  if (w.startsWith("cél")) return "Az ár elérte a célt.";
  if (w.startsWith("időkorlát")) return "Lejárt a szabály ideje, ezért az aktuális áron zárt.";
  return "A szabály kiszálló jele zárta.";
}
