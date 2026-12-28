import assert from "node:assert/strict";
import test from "node:test";
import * as R from "../lib/riport";
import type { Trade } from "../lib/naplo";
const t0 = Date.parse("2026-12-28T10:00:00Z"), iso = (m: number) => new Date(t0 + m * 60e3).toISOString();
const tr = (id: number, sym: string, side: "buy" | "sell", a: number, z: number, i: number, o: number, lots = 1, fee = -5): Trade => ({ id: String(id), sym, side, lots, open: iso(a), close: iso(z), in: i, out: o, pnl: (side === "buy" ? 1 : -1) * (o - i) * lots * 100, fee });
const T = [tr(1, "XAUUSD", "buy", 0, 5, 100, 101), tr(2, "XAUUSD", "buy", 6, 9, 100, 102), tr(3, "XAUUSD", "sell", 10, 15, 100, 103), tr(4, "BTCUSD", "sell", 16, 20, 50, 51), tr(5, "XAUUSD", "sell", 21, 30, 100, 96)];
test("report: the money adds up, runs and the worst fall are right", () => {
  assert.deepEqual(R.money(T), { win: 700, loss: -400, fee: -25, net: 275 }); const e = R.extremes(T)!; assert.deepEqual([e.win.n, e.win.net, e.lose.n, e.lose.net], [2, 290, 2, -410]); assert.equal(e.best.id, "5"); assert.equal(e.worst.id, "3"); assert.equal(e.dd, 410); assert.deepEqual(R.below(T).map((x) => x.v), [0, 0, -305, -410, -15]); assert.equal(R.extremes([]), null);
});
test("report: sides and markets give back the whole", () => {
  const s = R.sides(T); assert.equal(s.buy.net + s.sell.net, 275); assert.equal(s.buy.rate, 1); const m = R.markets(T); assert.equal(m[0].sym, "XAUUSD"); assert.deepEqual(m[0].line, [0, 95, 290, -15, -15, 380]); assert.equal(m[1].pf, 0);
  const many = R.markets([...T, tr(6, "A", "buy", 31, 32, 1, 1.1), tr(7, "B", "buy", 33, 34, 1, 1.1)]); assert.deepEqual(many.map((x) => x.sym), ["XAUUSD", "BTCUSD", "Többi"]); assert.equal(many[2].n, 2);
});
test("report: open size adds up only while trades overlap, opposite ones on one market cancel", () => {
  const o = R.exposure([tr(1, "XAUUSD", "buy", 0, 10, 100, 101), tr(2, "XAUUSD", "buy", 5, 12, 100, 101), tr(3, "XAUUSD", "sell", 6, 7, 100, 99)], 10000); assert.equal(Math.round(o.top!.x * 100) / 100, 2); assert.equal(o.top!.t, t0 + 5 * 60e3); assert.equal(o.line[o.line.length - 1].x, 0); assert.equal(Math.round(o.line[2].x), 1);
});
test("report: the reach uses whole minutes inside the trade and the broker's price", () => {
  const b = Array.from({ length: 40 }, (_, i) => ({ time: t0 / 1000 + i * 60, high: 106, low: 104 })); b[2] = { ...b[2], high: 109, low: 103 }; b[5] = { ...b[5], high: 150, low: 60 };   // the broker is about 5 lower; minute 5 is the one it was closed in
  const r = R.reach([tr(1, "XAUUSD", "buy", 0, 5, 100, 101), tr(2, "XAUUSD", "buy", 6, 9, 100, 100.5), tr(3, "XAUUSD", "sell", 10, 15, 100, 100.2), tr(4, "XAUUSD", "sell", 16.2, 16.8, 100, 99.9)], b, "XAUUSD"); assert.equal(r.length, 3); assert.ok(Math.abs(r[0].up - 400) < 60 && Math.abs(r[0].dn + 200) < 60, JSON.stringify(r[0])); assert.ok(r.every((x) => x.up >= Math.max(0, x.got) - 1e-9 && x.dn <= Math.min(0, x.got) + 1e-9));
  const k = R.kept(r); assert.ok(k.share! > 0 && k.share! < 1); assert.equal(R.windows(T).length, 1);
});
