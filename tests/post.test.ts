import test from "node:test";
import assert from "node:assert/strict";
import { closePost, held, openPost } from "../lib/elo/post";
const t = { id: "ELO-1", strategy: "orb", symbol: "GOLD", timeframe: "15m", side: "sell" as const, qty: 32, entry: 3582.3, stop: 3615.6, init_stop: 3615.6, target: 3517.8, opened_at: "2026-12-23T15:16:07Z", closed_at: null, exit: null, pnl: null, r: null, exit_reason: null, upnl: 0 };
test("opening post: levels, money at risk, time in Vienna", () => {
  const s = openPost(t, 1.0725, "Trend is down <b>.");
  assert.match(s, /Gold short opened/); assert.match(s, /3,582\.3<\/b> at 16:16/); assert.match(s, /−\$1,066 \(−€994\)/); assert.match(s, /\+\$2,064/); assert.match(s, /NY Opening Range Breakout, 15m/); assert.ok(!/down <b>/.test(s));
});
test("closing post says a loss plainly and counts winners and losers", () => {
  const c = { ...t, closed_at: "2026-12-23T18:36:07Z", exit: 3615.6, pnl: -1070, r: -1, exit_reason: "stop" }, w = { ...c, id: "2", pnl: 500 };
  const s = closePost(c, 1.0725, [c, w, t], 106_180);
  assert.match(s, /🔴 <b>Gold short closed: −\$1,070/); assert.match(s, /held 3h 20m/); assert.match(s, /hit the stop loss/); assert.match(s, /Closed trades: 2 · won 1, lost 1/); assert.match(s, /€99,002/);
});
test("holding time over days", () => assert.equal(held("2026-12-21T10:00:00Z", "2026-12-23T13:05:00Z"), "2d 3h"));
