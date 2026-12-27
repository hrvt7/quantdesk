import test from "node:test"; import assert from "node:assert/strict"; import type { Trade } from "../lib/naplo"; import { atStop, watch } from "../lib/figyelo";
const S = { limit: 200, cool: 30 }, T = Date.parse("2026-12-27T10:00:00Z"), iso = (m: number) => new Date(T + m * 60e3).toISOString();
const t = (id: string, o: number, c: number | null, x: Partial<Trade> = {}): Trade => ({ id, sym: "BTCUSD", side: "buy", lots: 1, open: iso(o), in: 50000, sl: 49900, fee: -30, ...(c == null ? {} : { close: iso(c), out: 49900, pnl: -94 }), ...x });
const loss = t("1", -60, -10), go = (l: Trade[], min: number, seen: string | null = null, s = S) => watch(l, s, seen, T + min * 60e3, "€");
test("a calm trade with a stop says nothing", () => { assert.equal(go([t("1", -90, -45), t("2", 0, null, { fee: -15 })], 1), null); });
test("revenge, once", () => { const l = [loss, t("2", 0, null, { fee: -15 })], a = go(l, 1)!; assert.match(a.text, /10 perccel egy 124 €-s bukó után/); assert.doesNotMatch(a.text, /lot:|stop/); assert.equal(go(l, 2, a.seen), null); assert.equal(go(l, 20), null); });
test("no stop: a minute and a half of patience, then everything in one message", () => {
  const l = [loss, t("2", 0, null, { sl: undefined, lots: 2 })]; assert.equal(go(l, 1), null); const a = go(l, 2)!; assert.match(a.text, /Nincs rajta stop/); assert.match(a.text, /türelmi időd 30 perc/); assert.match(a.text, /1 helyett 2/);
  assert.equal(go([t("2", 0, null, { fee: -15 })], 2), null);
});
test("the stop is worth more than the limit", () => { const n = t("2", 0, null, { sl: 49500, fee: -15 }); assert.ok(Math.abs(atStop(n, [loss, n])! - (500 * 0.94 + 30)) < 0.01); assert.match(go([t("1", -90, -45), n], 1)!.text, /kb\. 500 € a bukó\. A határod 200 €/); assert.equal(atStop({ ...n, sl: 50100 }, [loss, n]), null); assert.equal(atStop(n, [n]), null); });
test("adding to a losing one; robots and old trades stay out", () => {
  assert.match(go([t("1", -5, null, { in: 50100 }), t("2", 0, null)], 1)!.text, /töltöttél rá/);
  assert.equal(go([{ ...loss, magic: 7 }, t("2", 0, null, { fee: -15 })], 1), null); assert.equal(go([loss, t("2", 0, null, { magic: 7, sl: undefined })], 3), null);
  const old = Date.parse("2026-12-26T10:00:00Z"); assert.equal(watch([{ ...loss, open: new Date(old).toISOString(), close: new Date(old + 60e3).toISOString() }, { ...t("2", 0, null), open: new Date(old + 120e3).toISOString() }], S, null, old + 180e3, "€"), null);
  assert.doesNotMatch(go([loss, t("2", 0, null)], 1)!.text, /http|vercel/);
});
test("the loss that ends the day is told once, every trade after it gets a line", () => {
  const D = { ...S, stop: 2 }, l = [t("1", -120, -100), t("2", -60, -40), t("3", -30, -3)], a = go(l.slice(0, 2), -39, null, D)!; assert.match(a.text, /Ma ez volt a 2\. bukód/); assert.match(a.text, /248 €/); assert.equal(go(l.slice(0, 2), -38, a.seen, D), null);
  assert.equal(go(l.slice(0, 1), -99, null, D), null); assert.equal(go(l.slice(0, 2), -39, null, S), null); assert.equal(go(l.slice(0, 2), 0, null, D), null, "an old loss is not news");
  const n = t("4", 40, null, { fee: -15 }); assert.match(go([...l, n], 41, a.seen, D)!.text, /Ma már 3 bukód volt, összesen 372 €\. A szabályod: 2 bukó/);
  const won = t("2", -60, -40, { pnl: 300 }), next = t("5", 0, null, { fee: -15 }); assert.equal(go([l[0], won, next], 1, null, D), null);
});
