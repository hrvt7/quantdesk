import test from "node:test";
import assert from "node:assert/strict";
import { amount, fit, frame, group, positions } from "../lib/kartya";
import type { Trade } from "../lib/naplo";

const t = (id: string, open: string, close: string, side: "buy" | "sell", lots: number, i: number, o: number, pnl: number, fee: number, sym = "XAUUSD"): Trade => ({ id, sym, side, lots, open: `2026-12-28T${open}Z`, close: `2026-12-28T${close}Z`, in: i, out: o, pnl, fee });
test("fills opened together and closed together are one card, with the fees in the number", () => {
  const p = positions([t("1", "14:57:15", "15:01:04", "buy", 5, 3587.29, 3591.93, 2159.53, -23.55), t("2", "14:57:30", "15:01:04", "buy", 5, 3586.9, 3591.93, 2341.04, -23.55), t("3", "15:03:21", "15:11:23", "sell", 5, 3593.25, 3592.46, 367.63, -23.58), t("4", "14:58:00", "15:09:00", "buy", 1, 3588, 3590, 180, -4.7), { ...t("5", "15:20:00", "15:21:00", "buy", 1, 1, 1, 0, 0), close: undefined }]);
  assert.deepEqual(p.map((x) => [x.id, x.n, x.lots]), [["3x1", 1, 5], ["4x1", 1, 1], ["1x2", 2, 10]]);
  const a = p[2]; assert.equal(+a.net.toFixed(2), 4453.47); assert.equal(+a.in.toFixed(3), 3587.095); assert.equal(+a.out.toFixed(2), 3591.93); assert.equal(a.open, "2026-12-28T14:57:15Z");
  assert.equal(amount(a.net, "EUR"), "+€4,453"); assert.equal(amount(-1277.54, "EUR"), "−€1,278"); assert.equal(amount(-0.4, "USD"), "−$0.40");
});
test("a short trade is drawn on minutes, a long one on bigger candles, both with what came before", () => {
  const a = frame({ open: "2026-12-28T14:57:15Z", close: "2026-12-28T15:01:04Z" }); assert.equal(a.sec, 60); assert.equal(a.from, Date.parse("2026-12-28T14:21:00Z") / 1000); assert.equal(a.to, Date.parse("2026-12-28T15:08:00Z") / 1000);
  assert.equal(frame({ open: "2026-12-28T07:31:00Z", close: "2026-12-28T20:00:00Z" }).sec, 900); assert.equal(frame({ open: "2026-12-28T10:00:00Z", close: "2026-12-28T12:00:00Z" }).sec, 300);
});
test("the candles are moved to the broker's price and hold the price paid; a running candle is left out", () => {
  const s = (x: string) => Date.parse(`2026-12-28T${x}Z`) / 1000, bar = (x: string, o: number, c: number) => ({ time: s(x), open: o, high: Math.max(o, c) + 0.2, low: Math.min(o, c) - 0.2, close: c, volume: 1 });
  const p = positions([t("1", "14:57:15", "14:59:04", "buy", 5, 3587.3, 3591.9, 100, -1)])[0], b = fit(p, [bar("14:56:00", 3593, 3593.4), bar("14:57:00", 3593.4, 3594.2), bar("14:58:00", 3594.2, 3597), bar("14:59:00", 3597, 3598.6), bar("15:00:00", 3598.6, 3599)], 60, s("15:00:30"));
  assert.equal(b.length, 4); const e = b[1], x = b[3]; assert.ok(e.low <= 3587.3 && e.high >= 3587.3); assert.ok(x.low <= 3591.9 && x.high >= 3591.9); assert.ok(Math.abs(b[0].close - 3587.2) < 0.6);
  assert.deepEqual(group([bar("14:55:00", 1, 2), bar("14:56:00", 2, 5), bar("15:00:00", 5, 4)], 300).map((q) => [q.time, q.open, q.close, q.high]), [[s("14:55:00"), 1, 5, 5.2], [s("15:00:00"), 5, 4, 5.2]]);
});
