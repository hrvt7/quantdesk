// A trade shows the same prices in the signal, on the stream, on the picture and in the closing post, however the gap to spot moves in between.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { ownPx, setGap, tpx } from "../lib/elo/en";
import { untilExit, withGap } from "../lib/elo/gaps";
import { closePost, closeRows, openPost, type PostTrade } from "../lib/elo/post";
import { wayPost } from "../lib/elo/pulse";
const raw = { id: "ELO-turtle55-GOLD-1h-1", strategy: "turtle55", symbol: "GOLD", timeframe: "1h", side: "buy", qty: 20, entry: 3661.7, stop: 3635.23, init_stop: 3635.23, target: 3705.94, opened_at: "2026-12-24T07:01:07Z", closed_at: "2026-12-24T16:42:06Z", exit: 3635.23, pnl: -536.89, r: -1, exit_reason: "stop", upnl: null } as PostTrade;
const num = (s: string) => Number(s.replace(/[$,+]/g, "").replace("−", "-"));
test("the closing repeats the prices of the signal after the gap has moved (Dec 24: 3,656.3 became 3,656.0)", () => {
  const [t] = withGap([raw], [{ id: "d-turtle55-GOLD-1h-1", data: { gap: 5.42 } }]) as PostTrade[];
  setGap("GOLD", 5.42); const o = openPost(t); setGap("GOLD", 7.9); const c = closePost(t, [t], 107_250, 106_713), w = wayPost({ ...t, closed_at: null }, 3638)!.text;
  assert.match(o, /Entry +3,656\.3\nStop +3,629\.8/); assert.match(c, /Entry +3,656\.3\nExit +3,629\.8 +−\$529\nCosts +−\$8\nHeld +9h 41m/); assert.match(w, /stop is at 3,629\.8/); assert.equal(openPost(t), o); setGap("GOLD", 0);
});
test("the gap is found in the decision or, without it, in the opening post; other trades stay as they are", () => {
  assert.equal(withGap([raw], [{ id: `ch-o-${raw.id}`, data: { gap: 4 } }])[0].gap, 4); assert.equal(withGap([raw], [{ id: "d-other", data: { gap: 4 } }])[0].gap, undefined); assert.equal(withGap([{ id: "A2-x" }], [{ id: "d2-x", data: { gap: 3 } }])[0].gap, 3); assert.equal(tpx({ symbol: "GOLD" }, 3600), "3,600.0");
});
test("exit and costs always add up to the headline, to the dollar", () => {
  for (let i = 0; i < 3000; i++) { const side = i % 2 ? "buy" : "sell", exit = 3600 + (i * 7.31) % 120, qty = 1 + (i * 3.7) % 40, pnl = (side === "buy" ? 1 : -1) * (exit - 3660) * qty - (i % 23) * 0.77, r = closeRows({ ...raw, side, entry: 3660, exit, qty, pnl } as PostTrade); assert.equal(r.reduce((a, x) => a + (x[2] ? num(x[2]) : 0), 0), Math.round(pnl) + 0); }
});
test("the first row of the closing table never reaches the corner where Telegram draws its icon", () => {
  const rows = closePost(raw, [raw], 1e5, 99_000).match(/<pre>([\s\S]*?)<\/pre>/)![1].split("\n"); assert.ok(rows[0].length + 5 <= Math.max(...rows.map((r) => r.length)));
});
test("the picture ends with the candle as it stood at the exit", () => {
  const slot = Date.parse("2026-12-24T16:00:00Z") / 1000, b = (time: number, low: number) => ({ time, open: 3640, high: 3643, low, close: 3641, volume: 1 });
  const out = untilExit([b(slot - 3600, 3636), b(slot, 3600)], [b(slot, 3638), b(slot + 41 * 60, 3637), b(slot + 50 * 60, 3600)], raw.closed_at!, 3635.23, 3600), z = out[out.length - 1];
  assert.equal(out.length, 2); assert.equal(z.low, 3635.23); assert.equal(z.close, 3635.23); assert.equal(z.high, 3643);
});
test("no code for the public prints a trade's own price with the gap of the moment", () => {
  for (const d of ["lib/elo", "app/elo", "app/api/elo/brain"]) for (const f of readdirSync(d).filter((x) => /\.tsx?$/.test(x))) assert.doesNotMatch(readFileSync(`${d}/${f}`, "utf8"), /fpx\([\w.]+, (Number\()?(t|x|open|held|pos)\.(entry|stop|init_stop|target|exit)\b/, `${d}/${f}: use tpx`);
});
test("a public gold trade is done when the broker reaches the announced price (Dec 29: spot was there, the contract missed by 30 cents)", () => {
  const t = { symbol: "GOLD", opened_at: "2026-12-30T14:46:00Z", gap: 6.6 }, target = 3550.7, stop = 3605.9;   // announced: target 3,544.1, stop 3,599.3
  assert.ok(Math.abs(ownPx(t, 3551.0, 8.2) - 3549.4) < 1e-9);          // spot 3,542.8 is below the announced target
  assert.ok(ownPx(t, 3551.0, 8.2) <= target && 3551.0 > target);
  assert.ok(ownPx(t, 3606.5, 8.2) < stop && ownPx(t, 3607.6, 8.2) >= stop);   // the stop moves the same way
  assert.equal(ownPx({ ...t, opened_at: "2026-12-29T14:46:10Z" }, 3551, 8.2), 3551);   // the trade that was open that day keeps its old rule
  assert.equal(ownPx({ ...t, gap: null }, 3551, 8.2), 3551); assert.equal(ownPx(t, 3551, 0), 3551);
  assert.equal(ownPx(t, 3551, 40), 3551);                              // a broken quote must not close a trade
  assert.equal(ownPx({ ...t, symbol: "SILVER" }, 41, 1), 41);
});
