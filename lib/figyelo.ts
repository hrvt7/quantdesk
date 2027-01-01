import { byHand, closed, dayOf, flags, lossesOn, net, openedOn, ratioOf, RR_MIN, weekLoss, type Settings, type Trade } from "./naplo";
import { worth } from "./prop";

/** Live watch: right after a trade opened by hand, says in the private chat which of the trader's own rules it breaks. Facts and numbers only.
 *  One message a trade; a missing stop gets a minute and a half, because many set it right after the entry. */
export const FRESH = 15 * 60e3, GRACE = 90e3;
const money = (x: number, cur: string) => `${Math.abs(Math.round(x)).toLocaleString("hu-HU")} ${cur}`, lot = (x: number) => x.toLocaleString("hu-HU", { maximumFractionDigits: 2 });
/** What the stop would lose together with the fees; null when there is no stop, when it is already past the entry, or when the market's lot value is not known yet. */
export function atStop(t: Trade, all: Trade[]) {
  if (!t.sl) return null; const d = (t.side === "buy" ? 1 : -1) * (t.in - t.sl), w = worth(all, t.sym); if (d <= 0 || w == null) return null;
  return d * w * t.lots + 2 * Math.abs(t.fee ?? 0);   // half of the commission is charged at the opening
}
export function reasons(t: Trade, all: Trade[], s: Settings, now: number, cur: string): string[] {
  const own = byHand(all), f = flags(own, {}, s).get(t.id); if (!f) return [];
  const at = Date.parse(t.open), last = closed(own).filter((x) => x.id !== t.id && Date.parse(x.close!) <= at).slice(-1)[0], out: string[] = [], risk = atStop(t, all);
  if (f.has("bosszu") && last) { const m = Math.max(0, Math.floor((at - Date.parse(last.close!)) / 60e3)); out.push(`${m < 1 ? "Egy percen belül" : `${m} perccel`} egy ${money(net(last), cur)}-s bukó után nyitottad. A türelmi időd ${s.cool} perc.`); }
  const lost = s.stop ? lossesOn(own.filter((x) => x.id !== t.id), at) : []; if (s.stop && lost.length >= s.stop) out.push(`Ma már ${lost.length} bukód volt, összesen ${money(lost.reduce((a, x) => a + net(x), 0), cur)}. A szabályod: ${s.stop} bukó után vége a napnak.`);
  if (f.has("sok_kotes")) out.push(`Ez ma a ${openedOn(own, at)}. kötésed. A napi határod ${s.maxDay}.`);
  if (f.has("heti_limit")) out.push(`A heted már ${money(weekLoss(own.filter((x) => x.id !== t.id), at), cur)} mínuszban van. A heti határod ${money(s.week ?? 0, cur)}: erre a hétre vége.`);
  if (f.has("rossz_arany")) out.push(`A cél a stop távolságának csak ${(ratioOf(t) ?? 0).toLocaleString("hu-HU", { maximumFractionDigits: 1 })}-szerese. A szabályod: legalább ${RR_MIN}-szerese.`);
  if (f.has("ratoltes")) out.push("Mínuszban lévő kötésre töltöttél rá, ugyanabba az irányba.");
  if (f.has("lot_no") && last && dayOf(last.close!) === dayOf(t.open)) out.push(`Bukó után nagyobb a lot: ${lot(last.lots)} helyett ${lot(t.lots)}.`);
  if (!t.sl && now - at >= GRACE) out.push("Nincs rajta stop.");
  if (risk != null && risk > s.limit * 1.1) out.push(`Ha a stop kiüt, kb. ${money(risk, cur)} a bukó. A határod ${money(s.limit, cur)}.`);
  return out;
}
/** seen: ids already reported, newest last. Returns the message and the list to keep; nothing is marked until there is something to say. */
export function watch(all: Trade[], s: Settings, seen: string | null, now: number, cur: string): { text: string; seen: string } | null {
  const had = (seen ?? "").split(",").filter(Boolean), lines: string[] = [], ids: string[] = [];
  const lost = s.stop ? lossesOn(byHand(all), now) : [], hit = s.stop ? lost[s.stop - 1] : undefined, key = hit && `nap${dayOf(hit.close!)}`;   // the loss that ends the day, told once
  if (hit && key && now - Date.parse(hit.close!) <= FRESH && !had.includes(key)) { ids.push(key); lines.push(`🛑 <b>Ma ez volt a ${s.stop}. bukód</b>\nÖsszesen ${money(lost.reduce((a, x) => a + net(x), 0), cur)}. A szabályod szerint mára vége.`); }
  for (const t of byHand(all)) {
    const age = now - Date.parse(t.open); if (age < 0 || age > FRESH || had.includes(t.id)) continue;
    const r = reasons(t, all, s, now, cur); if (!r.length || (!t.sl && !t.close && age < GRACE)) continue;   // wait for the stop, so that everything fits into one message
    ids.push(t.id); lines.push(`👀 <b>${t.sym} ${t.side === "buy" ? "vétel" : "eladás"}, ${lot(t.lots)} lot</b>\n${r.join("\n")}`);
  }
  return ids.length ? { text: lines.join("\n\n"), seen: [...had, ...ids].slice(-30).join(",") } : null;
}
