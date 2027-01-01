import assert from "node:assert/strict"; import { test } from "node:test";
import { fresh, unusual, unusualText } from "../lib/szokatlan";
const flat = (n: number) => Array.from({ length: n }, (_, i) => ({ time: i * 900, open: 100, high: 100.5, low: 99.5, close: 100 + (i % 2 ? 0.1 : -0.1), volume: 10 }));
test("a candle three times the usual is found, with its close and volume", () => {
  const b = flat(120); assert.equal(unusual(b), null); b.push({ time: 120 * 900, open: 100, high: 104, low: 99.9, close: 103.8, volume: 45 });
  const u = unusual(b)!; assert.equal(u.side, 1); assert.ok(u.x > 3.9 && u.x < 4.3); assert.ok(u.strong && !u.back); assert.equal(u.vol, 4.5); assert.ok(fresh(b));
  b.push({ time: 121 * 900, open: 103.8, high: 104, low: 99, close: 101.9, volume: 10 }); assert.ok(unusual(b)); assert.equal(fresh(b), null, "the second of a run is not said again");
});
test("text: numbers only where measured, never a signal", () => {
  const u = { time: 0, x: 3.4, side: -1 as const, strong: false, back: true, vol: 5 };
  assert.match(unusualText("arany", "GOLD", "15m", u), /3,4-szerese, lefelé, de a zárás visszajött[\s\S]*6.?730 eset[\s\S]*1,4-szer[\s\S]*Tény, nem jelzés/);
  assert.match(unusualText("Bitcoin", "BTC", "1h", u), /forgalom a szokásos 5,0-szerese[\s\S]*1 380 eset/); assert.match(unusualText("Ezüst", "SILVER", "15m", u), /nem mértük/);
});
