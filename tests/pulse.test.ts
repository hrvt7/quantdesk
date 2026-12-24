import test from "node:test";
import assert from "node:assert/strict";
import { setGap } from "../lib/elo/en";
import { eveningPost, headsPost, headsUp, missPost, morningPost, passPost, wayPost } from "../lib/elo/pulse";
setGap("GOLD", 5);
const now = 1798100000, T = (p: number, side: 1 | -1, left = 600, tf = "15m") => ({ rule: "orb", name: "NY Opening Range Breakout", tf, side, price: p, at: now + left });
const t = { id: "ELO-1", strategy: "orb", symbol: "GOLD", timeframe: "15m", side: "buy" as const, qty: 20, entry: 3660, stop: 3640, init_stop: 3640, target: 3700, opened_at: "2026-12-24T07:01:07Z", closed_at: null, exit: null, pnl: null, r: null, exit_reason: null, upnl: 0 };
test("a heads-up needs a level that is close, not passed, with time left on the candle", () => {
  assert.equal(headsUp([T(3662, 1)], 3660, now)?.price, 3662); assert.equal(headsUp([T(3665, 1)], 3660, now), null); assert.equal(headsUp([T(3659, 1)], 3660, now), null); assert.equal(headsUp([T(3662, 1, 60)], 3660, now), null); assert.equal(headsUp([T(3658.5, -1)], 3660, now)?.side, -1);
  const s = headsPost(headsUp([T(3662, 1)], 3660, now)!, 3660); assert.match(s, /LONG/); assert.match(s, /3,655\.0, \$2\.0 below/); assert.match(s, /no trade yet/);
});
test("a miss is told only when the candle closed short of the level", () => { const h = T(3662, 1); assert.match(missPost(h, 3660.5)!, /\$1\.5 short of 3,657\.0/); assert.equal(missPost(h, 3663), null); });
test("halfway and close to the stop, nothing in between", () => { assert.equal(wayPost(t, 3681)!.k, "half"); assert.match(wayPost(t, 3681)!.text, /\+\$420/); assert.equal(wayPost(t, 3644)!.k, "stop"); assert.equal(wayPost(t, 3650), null); assert.equal(wayPost(t, 3670), null); });
test("morning, evening and a passed signal: paper label, no address", () => {
  const all = [morningPost(3665, 3620, 3660, t), eveningPost([{ ...t, pnl: -500, closed_at: "x" }], null, 3660, -12, 106600, 107160), eveningPost([], t, 3650, 4, 107160, 107160), passPost("sell", "Too close <b>."), headsPost(T(3662, 1), 3660)];
  for (const s of all) { assert.match(s, /[Pp]aper account/); assert.doesNotMatch(s, /https?:|www\.|vercel|undefined|NaN/); }
  assert.match(all[1], /1 trade closed, −\$500/); assert.match(all[1], /down \$12 today/); assert.match(all[2], /−\$200 right now/);
});
