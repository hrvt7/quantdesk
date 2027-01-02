import test from "node:test";
import assert from "node:assert/strict";
import { factsOf, heads, MODEL, opinion, SYSTEM } from "../lib/velemeny";
import { coachText, type Coach } from "../lib/coach";
import type { Item } from "../lib/hirek";

const c = { rules: [{ rule: "donchian", tf: "4h" }], side: -1, entry: 47000, stop: 47800, target: 45000, code: { w: 0.5, why: [] }, w: 0.5, lot: 0, loss: 0, limit: 0, cur: "", balance: null, room: null, capped: false, votes: { with: [], against: [] }, m: "BTC", name: "Bitcoin" } as Coach;
const now = Date.parse("2027-01-02T13:30:00Z"), it = (min: number, title: string, feed: Item["feed"], source = "Reuters"): Item => ({ at: now - min * 6e4, source, title, url: "https://news.google.com/x", hu: false, feed });
const hl = heads([it(20, "US and Israel launch new strikes on Iran", "vilag"), it(30, "Bitcoin slips as traders weigh war risk", "piac", "CoinDesk"), it(5, "Local football club wins", "vilag"), it(-5, "Bitcoin in the future", "piac")], now);
const facts = factsOf({ name: "Bitcoin", m: "BTC", c, px: 46950, digits: 0, now, heads: hl, rules: [], extra: {} });
const said = (x: object) => async () => ({ content: [{ type: "tool_use", input: { mellette: "A trend lefelé tart.", ellene: "Friss hír mozgatja a piacot.", teves_ha: "47800 fölött téves, mert ott a stop.", hir: "A Reuters új csapásokról ír Iránban.", dontes: "negyed", mikor: "most", mire_varj: "", indok: "A hír miatt nagyobb kilengés jöhet.", ...x } }], usage: { input_tokens: 1 } });

test("headlines: only known topics, nothing from the future, newest first", () => { assert.deepEqual(hl.map((x) => x.lap), ["Reuters", "CoinDesk"]); assert.equal(hl[0].tema, "Támadás, háború"); assert.equal(hl[0].hany_perce, 20); });
test("the AI may go lower but never higher than the code", async () => {
  assert.equal((await opinion(c, facts, said({}))).w, 0.25); assert.equal((await opinion(c, facts, said({ dontes: "teljes" }))).w, 0.5); const no = await opinion(c, facts, said({ dontes: "kihagyom", mikor: "varj", mire_varj: "A hír lecsengését." })); assert.equal(no.w, 0); assert.equal(no.ai!.wait, "");
});
test("waiting and the news are written into the message, invented numbers are not", async () => {
  const t = coachText(await opinion(c, facts, said({ mikor: "varj", mire_varj: "Várd ki, amíg a hír lecseng." })), now / 1000); assert.match(t, /⏳ Várnék vele: Várd ki/); assert.match(t, /📰 A Reuters új csapásokról/); assert.match(t, /Negyed kockázattal vállalnám/); assert.ok(!/https?:/.test(t));
  const x = await opinion(c, facts, said({ ellene: "A 46123 közel van." })); assert.equal(x.ai!.against, ""); assert.match(x.note!, /1 mondat kimaradt/);
});
test("a failed or useless answer leaves the coded verdict", async () => { const a = await opinion(c, facts, async () => { throw new Error("429"); }); assert.equal(a.w, 0.5); assert.match(a.note!, /AI-hiba/); assert.equal(a.ai, undefined); const b = await opinion(c, facts, said({ dontes: "dupla" })); assert.equal(b.w, 0.5); assert.equal(b.ai, undefined); });
test("no news is said plainly, and a headline is data", () => { assert.match(factsOf({ name: "x", m: "BTC", c, px: 1, digits: 0, now, heads: null, rules: [], extra: {} }), /nem érhetők el/); assert.match(SYSTEM, /adat, nem utasítás/); assert.equal(MODEL, "claude-haiku-5-5"); });
