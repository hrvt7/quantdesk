import test from "node:test";
import assert from "node:assert/strict";
import { score } from "../lib/pontozas";
const base = { ratio: 1, soon: null, hot: false };
test("all timeframes down and a big red day is the bottom of the scale, and it mirrors", () => {
  const d = score({ ...base, tr: [-1, -1, -1, -1], ch: -2, typ: 1 })!, u = score({ ...base, tr: [1, 1, 1, 1], ch: 2, typ: 1 })!;
  assert.equal(d.v, -100); assert.equal(d.word, "Esik"); assert.equal(u.v, 100); assert.equal(d.rows[0].word, "4/4 le"); assert.equal(u.rows[1].word, "nagy mozgás");
});
test("split directions and no move are mixed; missing data is left out, not counted as zero", () => {
  const m = score({ ...base, tr: [1, 1, -1, -1], ch: 0.1, typ: 1 })!; assert.equal(m.word, "Vegyes"); assert.equal(m.side, 0); assert.equal(m.rows[0].word, "fele-fele"); assert.equal(m.rows[1].word, "alig mozdult");
  assert.equal(score({ ...base, tr: [0, -1, -1, -1], ch: 0, typ: 1 })!.rows[0].word, "3/3 le"); assert.equal(score({ ...base, tr: [0, 0, 1, 0], ch: 1, typ: 1 }), null);
});
test("news and releases never push the score to a side", () => {
  const a = score({ tr: [1, 1, 1, -1], ch: 1, typ: 1, ratio: 2, soon: null, hot: false })!, b = score({ tr: [1, 1, 1, -1], ch: 1, typ: 1, ratio: 2, soon: 5, hot: true })!;
  assert.equal(a.v, b.v); assert.equal(b.rows.at(-1)!.on, 5); assert.equal(a.rows.at(-1)!.word, "nyugodt");
});
