import assert from "node:assert/strict";
import test from "node:test";
import type { Trade } from "../lib/naplo";
import { alarm, bookedToday, guard, worth } from "../lib/prop";
const P = { start: 80000, day: 5, max: 10 }, now = Date.parse("2026-12-27T08:52:00Z"), t = (id: string, side: "buy" | "sell", open: string, close: string | undefined, i: number, out: number | undefined, pnl: number, fee: number, sl?: number): Trade => ({ id, sym: "BTCUSD", side, lots: 1.6, open, close, in: i, out, pnl, fee, swap: 0, sl });
// the real morning of Dec 27: the broker's balance before midnight was 77 449.87
const ts = [t("1", "buy", "2026-12-26T21:49:04Z", "2026-12-27T06:55:00Z", 49207.05, 49281.91, 111.11, -47.85), t("2", "sell", "2026-12-27T06:57:14Z", "2026-12-27T06:59:49Z", 49292.2, 49330.88, -58.22, -47.92), t("3", "buy", "2026-12-27T07:00:06Z", "2026-12-27T07:03:24Z", 49316.42, 49373.51, 84.73, -47.95), t("4", "sell", "2026-12-27T07:03:55Z", "2026-12-27T07:12:34Z", 49382.12, 49560.69, -268.8, -48.07), t("5", "sell", "2026-12-27T07:12:58Z", "2026-12-27T07:22:55Z", 49488.42, 49525.02, -55.09, -48.1), t("6", "buy", "2026-12-27T07:23:53Z", undefined, 49560.01, undefined, 0, -24.08, 49436.39)];
const sync = { at: "2026-12-27T08:50:04Z", balance: 77023.54, equity: 77369.3 };
test("exam guard: the balance at midnight comes out to the cent, rooms follow from it", () => {
  const g = guard(P, sync, ts, now); assert.ok(Math.abs(g.dayStart - 77449.87) < 0.05, String(g.dayStart));
  assert.ok(Math.abs(g.daily.room - 3919.43) < 0.1); assert.ok(Math.abs(g.total.room - 5369.3) < 0.01); assert.equal(g.level, 0);
  assert.ok(Math.abs(g.stops!.equity - (77023.54 - 186.1 - 24.08)) < 1, String(g.stops!.equity)); assert.ok(Math.abs(worth(ts, "BTCUSD")! - 0.94) < 0.02); assert.equal(worth(ts, "XAUUSD"), null);
  assert.equal(guard(P, sync, [...ts.slice(0, 5), { ...ts[5], sl: undefined }], now).stops!.none, 1); assert.equal(guard(P, sync, ts.slice(0, 5), now).stops, null);
  assert.equal(bookedToday(ts, Date.parse("2026-12-28T08:00:00Z")), 0);
});
test("exam guard: each step speaks once a day, the stops once", () => {
  const at = (equity: number) => guard(P, { ...sync, equity }, ts.slice(0, 5), now); let r = alarm(at(77000), null, now, "€"); assert.equal(r.text, null);
  r = alarm(at(74600), r.mark, now, "€"); assert.match(r.text!, /közel a határ/); assert.equal(alarm(at(74500), r.mark, now, "€").text, null); r = alarm(at(73700), r.mark, now, "€"); assert.match(r.text!, /🟥/); r = alarm(at(73400), r.mark, now, "€"); assert.match(r.text!, /elérted/); assert.equal(alarm(at(73400), r.mark, now, "€").text, null);
  assert.match(alarm(at(74600), r.mark, now + 864e5, "€").text!, /közel/);
  const far = guard(P, sync, [...ts.slice(0, 5), { ...ts[5], sl: 46000 }], now), a = alarm(far, null, now, "€"); assert.match(a.text!, /stopja mind kiüt/); assert.equal(alarm(far, a.mark, now, "€").text, null); assert.doesNotMatch(a.text!, /http|vercel/);
});

test("trades of an earlier account do not eat into the limits of a new one", () => {
  const n = Date.parse("2026-12-28T08:00:00Z"), x = { id: "9", sym: "BTCUSD", side: "buy" as const, lots: 1, open: "2026-12-28T01:00:00Z", close: "2026-12-28T04:00:00Z", in: 50000, out: 48000, pnl: -1880, fee: -30 }, s = { at: "2026-12-28T08:00:00Z", balance: 80000, equity: 80000 };
  assert.equal(guard(P, s, [{ ...x, old: true }], n).dayStart, 80000); assert.equal(guard(P, s, [x], n).dayStart, 81910);
});
