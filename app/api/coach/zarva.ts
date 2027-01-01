// While a market is closed (weekend, holiday) its picture is drawn once an hour from its last open candles, so that the plan for the reopening can be read on the Coach page
// (Jan 1, Ádám: "mi történhet nyitás után … hogy nyitás után egy kész tervvel álljunk elő"). Nothing is announced and no rule is looked at. Markets with a spot index only: gold and silver.
import type { SupabaseClient } from "@supabase/supabase-js";
import { MARK, nowOf, wide, zones } from "@/lib/coach";
import { fourTrends } from "@/lib/earlyrange";
import { barOpen } from "@/lib/hours";
import { loadBars, SPOT_IX, type Bar, type TF as Tfm } from "@/lib/market";
import { priced } from "@/lib/szam";
import { tervOf } from "@/lib/terv";
import type { Say } from "./sajat";

export async function closedPic(o: { sb: SupabaseClient; token: string; dry: boolean; nowS: number; seen: string[]; say: Say }, m: string, name: string): Promise<void> {
  const ix = (SPOT_IX as Record<string, string>)[m], hour = `zarva-${m}-${Math.floor(o.nowS / 3600)}`; if (!ix) return;
  if (!o.dry) { if (o.seen.includes(hour)) return; const { data: ok } = await o.sb.rpc("coach_put", { token: o.token, id: hour, data: { kind: "left" }, claim: true }); if (ok !== true) return; }   // once an hour, whichever minute gets there first
  const [a, b, c, d] = await Promise.all([loadBars(ix, "15m", 700), loadBars(ix, "1h", 1000), loadBars(ix, "4h", 600), loadBars(ix, "1Dutc" as Tfm, 300)]);
  const shut = (x: Bar[], sec: number) => x.filter((q) => q.time + sec <= o.nowS && barOpen(m, q.time, sec)), m15 = shut(a, 900), h1 = shut(b, 3600), h4 = shut(c, 14400), d1 = shut(d, 86400), last = m15[m15.length - 1]; if (m15.length < 300 || h1.length < 600 || h4.length < 300 || d1.length < 200) return;
  const px = last.close, tr = fourTrends(h1, h4, d1, o.nowS, m);   // the last traded price: the index goes on moving while the market is closed
  const pic = priced(m, () => {
    const wd = wide(h1, h4, d1, px, o.nowS); wd.rows = wd.rows.filter((r) => r.hi > r.lo); wd.notes = wd.notes.filter((x) => !/^(Ma|Tegnap) /.test(x)); wd.hot = [];   // there is no today on a closed day
    return { ...nowOf({ px, at: o.nowS, m15, z: zones(h4, px, 8), runs: [], trends: tr, soon: null, near: null }), own: [], mt5: false, m, wide: wd, plan: tervOf(h1, h4, d1, px, tr, o.nowS), shut: true };
  });
  const id = `${m === "GOLD" ? "" : `${m}~`}pic-${last.time}`, text = `<b>${name}</b>${MARK}${JSON.stringify(pic)}`;
  if (!(await o.say(id, "pic", text)) && !o.dry) await o.sb.rpc("coach_put", { token: o.token, id, data: { kind: "pic", text }, claim: false });
}
