import type { Bar } from "./market";
// An unusually large candle, said as a fact (research/2027-01-01/szokatlan-gyertya; Jan 1, Ádám's "watch engine" list: volume spike, ATR move, anomaly; "Igen" to measuring it and wiring it into the Coach).
// Large: true range at least 3 times the median of the 96 candles before. Volume spike: at least 3 times the median volume of those candles.
// Measured 2009–2026 (gold) and 2020–2026 (coins): after a large candle the next 12 candles move more than at other times (AFTER, against all candles), on 15m with no direction at all.
// Direction only in one cell: Bitcoin 1h, large candle and volume spike together: +0.5 median ranges on in 12 hours, 1380 cases, t 3.9. Small and before costs: a fact for the journal and his private Telegram, not a signal.
export const BIG_X = 3, BACK = 96, PAUSE = 4;
/** [cases, how many times the usual the next 12 candles moved] */
export const AFTER: Record<string, [number, number]> = { "GOLD|15m": [6730, 1.4], "BTC|15m": [5884, 1.6], "ETH|15m": [5706, 1.5], "BTC|1h": [1780, 1.4], "ETH|1h": [1656, 1.4] };
export type Unusual = { time: number; x: number; side: 1 | -1; strong: boolean; back: boolean; vol: number | null };
const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
/** The candle at index i (default: the last one) when it is unusually large; closed candles, oldest first. */
export function unusual(b: Bar[], i = b.length - 1): Unusual | null {
  if (i < BACK + 1) return null; const tr = (k: number) => Math.max(b[k].high, b[k - 1].close) - Math.min(b[k].low, b[k - 1].close), past: number[] = []; for (let k = i - BACK; k < i; k++) past.push(tr(k));
  const m = med(past), c = b[i], x = m > 0 ? tr(i) / m : 0, side = Math.sign(c.close - c.open) as 1 | -1 | 0; if (x < BIG_X || !side) return null;
  const rng = Math.max(c.high - c.low, 1e-12), pos = side > 0 ? (c.close - c.low) / rng : (c.high - c.close) / rng, vs = b.slice(i - BACK, i).map((q) => q.volume ?? 0), vm = med(vs);
  return { time: c.time, x, side, strong: pos >= 0.75, back: pos < 0.5, vol: vm > 0 && (c.volume ?? 0) > 0 ? (c.volume ?? 0) / vm : null };
}
/** The first large candle of a run only, as in the measurement: none of the four candles before it was large. */
export const fresh = (b: Bar[]) => { const u = unusual(b); if (!u) return null; for (let k = 1; k <= PAUSE; k++) if (unusual(b, b.length - 1 - k)) return null; return u; };
const x1 = (v: number) => v.toLocaleString("hu-HU", { minimumFractionDigits: 1, maximumFractionDigits: 1 }), n0 = (v: number) => v.toLocaleString("hu-HU");
export function unusualText(name: string, m: string, tf: "15m" | "1h", u: Unusual): string {
  const a = AFTER[`${m}|${tf}`], hours = tf === "15m" ? "3 órában" : "12 órában", both = m === "BTC" && tf === "1h" && (u.vol ?? 0) >= BIG_X;
  return `<b>Szokatlanul nagy gyertya · ${name}, ${tf === "15m" ? "15 perces" : "1 órás"}</b>\nA mozgása a szokásos ${x1(u.x)}-szerese, ${u.side > 0 ? "felfelé" : "lefelé"}${u.strong ? ", erős zárással" : u.back ? ", de a zárás visszajött a gyertya közepéig" : ""}.${u.vol !== null && u.vol >= BIG_X ? ` A forgalom a szokásos ${x1(u.vol)}-szerese.` : ""}\n${
    both ? "Mérve (1 380 eset): nagy gyertya és forgalomugrás együtt után a Bitcoin 12 órán belül átlagosan tovább ment a gyertya irányába, egy szokásos órás mozgás felével; 100-ból 53-szor előbb ment tovább, mint vissza. Kis előny, díjak előtt."
    : a ? `Mérve (${n0(a[0])} eset): ilyen után a következő ${hours} a mozgás kb. ${x1(a[1])}-szer akkora, mint máskor. Irányt nem mond: ugyanannyiszor ment tovább, mint vissza.`
    : "Ezen a piacon nem mértük, mi szokott utána jönni."}\nTény, nem jelzés.`;
}
