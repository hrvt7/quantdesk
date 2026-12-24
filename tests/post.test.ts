import test from "node:test";
import assert from "node:assert/strict";
import { closePost, held, openPost } from "../lib/elo/post";
const t = { id: "ELO-1", strategy: "orb", symbol: "GOLD", timeframe: "15m", side: "sell" as const, qty: 32, entry: 3582.3, stop: 3615.6, init_stop: 3615.6, target: 3517.8, opened_at: "2026-12-23T15:16:07Z", closed_at: null, exit: null, pnl: null, r: null, exit_reason: null, upnl: 0 };
test("opening post: aligned levels, money at risk, Vienna time, the paper label, fits under a photo", () => {
  const s = openPost({ ...t, entry_bar: 1798038000, regime: "AI: half" });
  assert.match(s, /XAU\/USD SHORT/); assert.match(s, /Entry {3}3,582\.3\nStop {4}3,615\.6 {3}−\$1,066\nTarget {2}3,517\.8 {3}\+\$2,064/); assert.match(s, /NY Opening Range Breakout · 15m · 16:16 Vienna/); assert.match(s, /Paper account/); assert.match(s, /The rule: Breakout of the first 30 minutes.*The 15m candle that closed at 16:15 met it\. Taken at half size\./); assert.ok(s.length < 1024);
});
test("closing post says a loss plainly and counts winners and losers", () => {
  const c = { ...t, closed_at: "2026-12-23T18:36:07Z", exit: 3615.6, pnl: -1070, r: -1, exit_reason: "stop" }, w = { ...c, id: "2", pnl: 500 };
  const s = closePost(c, [c, w, t], 107_250, 106_180);
  assert.match(s, /❌ <b>XAU\/USD SHORT {2}−\$1,070/); assert.match(s, /Held +3h 20m/); assert.match(s, /hit the stop loss/); assert.match(s, /1 won, 1 lost<\/b> · account −1\.00%/); assert.match(s, /Paper account/);
});
test("holding time over days", () => assert.equal(held("2026-12-21T10:00:00Z", "2026-12-23T13:05:00Z"), "2d 3h"));
import { readFileSync } from "node:fs";
test("nothing that goes to the public carries a web address", () => {
  const c = { ...t, closed_at: "2026-12-23T18:36:07Z", exit: 3615.6, pnl: -1070, r: -1, exit_reason: "stop" }, url = /https?:|www\.|vercel|quantdesk|\.app\b/i;
  assert.doesNotMatch(openPost(t) + closePost(c, [c], 107_160, 106_000), url);
  for (const f of ["story", "card"]) assert.doesNotMatch(readFileSync(`lib/elo/${f}.tsx`, "utf8").replace(/http:\/\/www\.w3\.org\/2000\/svg/g, ""), url);
});
