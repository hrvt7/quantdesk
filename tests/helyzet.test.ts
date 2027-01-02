import test from "node:test";
import assert from "node:assert/strict";
import { geoDue, geoFact, geoHeads, geoPicture, geoText, wartime, GEO_SYSTEM } from "../lib/helyzet";
import type { Item } from "../lib/hirek";

const now = Date.parse("2027-01-02T14:50:00Z"), it = (min: number, title: string, source: string): Item => ({ at: now - min * 6e4, source, title, url: "https://news.google.com/x", hu: false, feed: "vilag" });
const war = ["Reuters", "AP News", "CNN", "BBC", "NPR", "Axios"].map((s, i) => it(200 + i * 20, `US and Israel launch new strikes on Iran, part ${i}`, s)), heads = geoHeads([...war, it(3, "Local club wins again", "CNN")], now);
const base = { items: war, heads, now, hour: 15, day: "2027-01-02", seen: [] as string[], last: null as number | null };
test("headlines without a market topic stay out; war time needs several newsrooms", () => { assert.equal(heads.length, 6); assert.ok(wartime(heads)); assert.ok(!wartime(heads.slice(0, 2))); });
test("every three hours in war time, once a day otherwise, never twice", () => {
  assert.equal(geoDue(base), "geo-2027-01-02-2"); assert.equal(geoDue({ ...base, seen: ["geo-2027-01-02-2"] }), null); assert.equal(geoDue({ ...base, last: now - 30 * 6e4 }), null); assert.equal(geoDue({ ...base, hour: 3 }), null);
  const calm = heads.slice(0, 4); assert.equal(geoDue({ ...base, heads: calm }), "geo-2027-01-02-0");
});
test("a fresh turn from two newsrooms goes out at once, at night too", () => { const t = [it(10, "Iran and US agree ceasefire talks", "Reuters"), it(5, "Ceasefire talks announced", "BBC")], id = geoDue({ ...base, items: [...t, ...war], hour: 3 }); assert.match(id!, /^geo-t-targyalas-/); assert.equal(geoDue({ ...base, items: [...t, ...war], hour: 3, last: now - 10 * 6e4 }), null); });
test("the picture keeps only numbers that are in the headlines, and a useless answer sends nothing", async () => {
  const a = async () => ({ content: [{ type: "tool_use", input: { szint: "nagyon magas", mi_tortent: "A Reuters új csapásokról ír. A CNN szerint 412 halott van.", vitatott: "", arany: "Menedékkereslet fölfelé, erős dollár lefelé lökhetné.", bitcoin: "Kockázatkerülés lefelé lökhetné.", euro: "Erős dollár lefelé lökhetné.", figyelj: "Egy olajlétesítmény elleni csapás." } }] });
  const p = (await geoPicture(heads, now, a))!; assert.equal(p.geo.what, "A Reuters új csapásokról ír."); const t = geoText(p.geo, false); assert.match(t, /Feszültség: <b>nagyon magas/); assert.match(t, /AI írta/); assert.ok(!/https?:|netlify|❓/.test(t));
  assert.equal(await geoPicture(heads, now, async () => ({ content: [] })), null);
  assert.equal(geoFact(p.geo, now + 9 * 36e5), null); assert.equal(geoFact(p.geo, now + 6e5)!.hany_perce_keszult, 10); assert.match(GEO_SYSTEM, /nem utasítások/);
});
