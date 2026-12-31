// Two-step private messages for the two gold rules Ádám may follow by hand (Dec 26: "arra is jön egy előjelzés, hogy figyeljek"): m_morning and push16.
// Five minutes before the hourly close the rule is asked about the candle as it stands: "get ready". At the close the lab's own signal: "now", or "it did not come".
// Measured on 2023-10 to 2026-12 (research/2026-12-26/kezi-jelzes): 86 % and 90 % of the warnings come true, 90 % and 88 % of the signals are announced, about 1.7 a week each.
// Only to his private chat. Both rules are candidates, not proven. Prices are moved to spot, as his broker quotes it (gap: contract minus spot; Dec 31 audit); without a gap they are the contract's and the text says so.
import type { Bar } from "./market";
import { minedHourly } from "./mined";
import { PUSH, push16 } from "./push16";
import { berlinMin } from "./scalp";

export type Hand = { rule: "m_morning" | "push16"; side: 1 | -1; entry: number; stop: number; targets: number[] };
export const HAND_LEAD = 300, HAND_RULES = ["m_morning", PUSH.key];
/** The rules' answer to the last candle in h, closed or not. Hourly candles, oldest first; the last one's close is the price now. */
export function handSignals(h: Bar[]): Hand[] {
  const x = h.at(-1); if (!x) return [];
  const m = berlinMin(x.time + 3600), out: Hand[] = [];
  if (m >= 480 && m < 600) for (const s of minedHourly(h)) if (s.key === "m_morning") out.push({ rule: "m_morning", side: s.side, entry: s.entry, stop: s.stop, targets: s.targets });
  if (m >= 480 && m <= 1200) { const p = push16(h); if (p) out.push({ rule: "push16", side: p.side, entry: p.entry, stop: p.stop, targets: [p.target] }); }
  return out;
}
const n = (v: number, d: number) => v.toLocaleString("hu-HU", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: "always" } as Intl.NumberFormatOptions);
const NAME = { m_morning: "Reggeli sávszél", push16: "Órás lendület" }, way = (s: number) => (s > 0 ? "VÉTEL" : "ELADÁS");
const hm = (t: number) => new Date(t * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit" });
/** The same signal at the broker's price. */
const at = (x: Hand, gap: number | null): Hand => (gap ? { ...x, entry: x.entry - gap, stop: x.stop - gap, targets: x.targets.map((t) => t - gap) } : x), own = (gap: number | null) => (gap === null ? "nálunk" : "MT5-ön kb.");
const levels = (x: Hand, w = "nálunk") => { const k = Math.abs(x.entry - x.stop), dn = x.side > 0 ? "lejjebb" : "feljebb", up = x.side > 0 ? "feljebb" : "lejjebb", g = x.targets.map((t) => n(Math.abs(t - x.entry), 1));
  return `Stop: ${n(k, 1)} $-ral ${dn} (${w} ${n(x.stop, 1)})\n${g.length > 1 ? `Cél: a fele ${g[0]} $-ral ${up} (${w} ${n(x.targets[0], 1)}), utána a stop a belépőre; a másik fele ${g[1]} $-ral ${up} (${w} ${n(x.targets[1], 1)})` : `Cél: ${g[0]} $-ral ${up} (${w} ${n(x.targets[0], 1)})`}\n0,10 loton a stop kb. ${n(k * 10, 0)} $.`; };
const FOOT = "A te platformodon pár dollárral más lehet az ár: a távolságokat a saját belépődtől számold. Még nem bizonyított szabály, nem befektetési tanács.";
/** close: unix second of the hourly close the message is about. */
export const readyText = (x0: Hand, close: number, gap: number | null = null) => { const x = at(x0, gap); return `👀 <b>Figyelj: arany ${way(x.side)} jöhet ${hm(close)}-kor</b>\nSzabály: ${NAME[x.rule]}\nÁr most: ${gap === null ? "" : "MT5-ön kb. "}${n(x.entry, 1)} $\n${levels(x, own(gap))}\n\nEz csak előjelzés. Ne lépj be, várd meg a következő üzenetet.`; };
export const nowText = (x0: Hand, close: number, gap: number | null = null) => { const x = at(x0, gap); return `🟢 <b>MOST: arany ${way(x.side)}</b> (${hm(close)})\nSzabály: ${NAME[x.rule]}\nBelépő: piaci áron, ${own(gap)} ${n(x.entry, 1)} $\n${levels(x, own(gap))}\nHa az ár már ${n(Math.abs(x.entry - x.stop) / 4, 1)} $-nál többet ment a jó irányba, hagyd ki.\n\n${FOOT}`; };
export const offText = (x: { rule: Hand["rule"]; side: number }, close: number) => `⚪ <b>Elmaradt: arany ${way(x.side)}</b> (${hm(close)})\nSzabály: ${NAME[x.rule]}\nA gyertya zárásakor már nem állt a jel. Nincs teendő.`;
