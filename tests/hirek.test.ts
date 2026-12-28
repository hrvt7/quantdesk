import test from "node:test";
import assert from "node:assert/strict";
import { after, kindOf, merge, parseFeed, turns, type Item } from "../lib/hirek";

const now = Date.parse("2026-12-28T19:30:00Z"), row = (t: string, s: string, d = "Mon, 28 Dec 2026 19:00:00 GMT", l = "https://news.google.com/rss/articles/x") => `<item><title>${t} - ${s}</title><link>${l}</link><pubDate>${d}</pubDate><source url="https://a.b">${s}</source></item>`;
test("only known newsrooms, this story, the last day and safe links get through", () => {
  const r = parseFeed(row("Trump&#39;s Cuba strike &amp; after", "Reuters") + row("Cuba hit", "Random Blog") + row("Gold falls", "Reuters") + row("Cuba old", "BBC", "Sat, 26 Dec 2026 19:00:00 GMT") + row("Cuba bad link", "BBC", undefined, "javascript:alert(1)"), false, now);
  assert.deepEqual(r.map((x) => [x.title, x.source]), [["Trump's Cuba strike & after", "Reuters"]]);
  assert.equal(merge([r, r]).length, 1);
});
test("a headline that warns or wonders is not a strike or an answer", () => {
  for (const t of ["Trump says Cuba will be hit with 'crippling' US attack if it retaliates", "Trump warns new strikes on Cuba could follow"]) assert.equal(kindOf(t), "kilatas", t);
  for (const t of ["Did the US strike Cuba? What we know", "Trump kiadta a parancsot: megtámadták Kubát, itt az újabb háború?", "US strikes Cuba in a major escalation", "US prepared for Cuba retaliation that never came"]) assert.equal(kindOf(t), null, t);
  assert.equal(kindOf("US launches second wave of strikes on Cuba"), "csapas"); assert.equal(kindOf("Újabb csapás érte Kubát"), "csapas");
  assert.equal(kindOf("Trump: A kubai rezsim tárgyalásra kész, nem tervezünk újabb támadásokat"), "targyalas"); assert.equal(kindOf("Cuba severs diplomatic ties with U.S. after attack"), "valasz"); assert.equal(kindOf("Kuba megszakította diplomáciai kapcsolatait az Egyesült Államokkal"), "valasz"); assert.equal(kindOf("US attack on Cuba pressures world stocks, lifts dollar"), "piac");
  assert.equal(kindOf("Cuba fires drones at US warship"), "valasz"); assert.equal(kindOf("Cuba and US agree to talks in Mexico"), "targyalas"); assert.equal(kindOf("China strongly condemns US attack on Cuba"), "nagyhatalom");
});
test("one newsroom is not a turn, two within 45 minutes are, and it speaks once", () => {
  const i = (m: number, source: string): Item => ({ at: now + m * 6e4, source, title: "US launches second wave of strikes on Cuba", url: "", hu: false });
  assert.equal(turns([i(0, "Reuters"), i(5, "Reuters")]).length, 0); assert.equal(turns([i(0, "Reuters"), i(60, "BBC")]).length, 0);
  const t = turns([i(0, "Reuters"), i(12, "BBC"), i(20, "CNBC")]); assert.equal(t.length, 1); assert.equal(t[0].at, now + 12 * 6e4);
  assert.equal(turns([i(0, "Reuters"), i(12, "BBC"), i(400, "CNBC"), i(410, "BBC")]).length, 2);
});
test("the move after a headline waits for the whole quarter hour", () => {
  const t0 = now / 1000, b = [0, 1, 2, 3].map((n) => ({ time: t0 + n * 300, open: 100 + n, close: 101 + n }));
  assert.equal(after(b, now + 6e4, now + 10 * 6e4), null); assert.equal(after(b, now + 6e4, now + 15 * 6e4), 3); assert.equal(after([], now, now + 36e5), null);
});
