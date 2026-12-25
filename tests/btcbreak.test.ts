import assert from "node:assert/strict";
import test from "node:test";
import { b20Entry, b20Exit, side200 } from "../lib/btcbreak";
import type { Bar } from "../lib/market";
const T = Date.parse("2026-12-15T00:00Z") / 1000, mk = (n: number, sec: number, f: (i: number) => number): Bar[] => Array.from({ length: n }, (_, i) => ({ time: T - (n - i) * sec, open: f(i), close: f(i), high: f(i) + 100, low: f(i) - 100, volume: 1 }));
test("Bitcoin 20-day breakout: only beyond the range, only with the 200-day side, once", () => {
  const up = mk(260, 86400, (i) => 40000 + i * 10), dn = mk(260, 86400, (i) => 60000 - i * 10), flat = mk(200, 14400, () => 50000), b = [...flat, { ...flat[199], time: T, close: 50500, high: 50600 }];
  assert.equal(side200(up, T), 1); assert.equal(side200(up.slice(-150), T), null);
  const x = b20Entry(b, up)!; assert.equal(x.side, 1); assert.equal(x.level, 50100); assert.ok(x.stop < 50500 && x.stop > 49500);
  assert.equal(b20Entry(b, dn), null); assert.equal(b20Entry(flat, up), null); assert.equal(b20Entry([...b, { ...b[200], time: T + 14400, close: 50700, high: 50800 }], up), null, "second candle");
  const down = [...flat, { ...flat[199], time: T, close: 49500, low: 49400 }]; assert.equal(b20Entry(down, dn)!.side, -1);
  assert.equal(b20Entry(b, dn, true)!.side, 1, "below the average: buys"); assert.equal(b20Entry(b, up, true), null); assert.equal(b20Entry(down, dn, true), null, "never sells"); assert.equal(b20Entry(down, up, true), null);
});
test("Bitcoin 20-day breakout: leaves on the opposite 10-day extreme, also when a run was missed", () => {
  const b = mk(200, 14400, () => 50000), e = b[150].time; assert.equal(b20Exit(b, 1, e), false); const c = b.map((x, i) => (i === 180 ? { ...x, close: 49000, low: 48900 } : x));
  assert.equal(b20Exit(c, 1, e), true); assert.equal(b20Exit(c, -1, e), false); assert.equal(b20Exit(c, 1, b[180].time), false);
});
