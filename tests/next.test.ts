import assert from "node:assert/strict";
import test from "node:test";
import type { Bar } from "../lib/market";
import { goldTriggers, nextView } from "../lib/elo/next";
import { nearest } from "../lib/elo/near";
import { prepare, signal } from "../lib/scalp";
let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647 - 0.5;
const walk = (n: number, sec: number, end: number, vol: number): Bar[] => { let c = 3600; return Array.from({ length: n }, (_, i) => { const o = c; c += rnd() * vol; return { time: end - (n - i) * sec, open: o, close: c, high: Math.max(o, c) + 1, low: Math.min(o, c) - 1, volume: 1 }; }); };
const T = Date.parse("2026-12-29T14:20:00Z") / 1000;   // Tuesday 15:20 in Vienna
test("next levels: beyond the level the rule signals, short of it nothing does", () => {
  let seen = 0; const kinds = new Set<string>();
  for (let r = 0; r < 60; r++) {
    const m15 = walk(299, 900, T - 300, 8), h1 = walk(299, 3600, T - 1200, 16), list = goldTriggers(m15, h1, null, T);
    for (const [b, sec, rules] of [[m15, 900, ["day_range", "orb"]], [h1, 3600, ["turtle55", "flag"]]] as const) {
      const last = b[b.length - 1].close, slot = Math.floor(T / sec) * sec;
      for (const k of rules) for (let d = -120; d <= 120; d += 3) { const p = last + d + 0.37, x = [...b, { time: slot, open: last, close: p, high: Math.max(last, p), low: Math.min(last, p), volume: 1 }], s = signal(k, prepare(x), x.length - 1)?.side ?? 0, mine = list.filter((t) => t.rule === k), up = mine.find((t) => t.side > 0), dn = mine.find((t) => t.side < 0); if (mine.some((t) => Math.abs(t.price - p) < 0.1)) continue;
        if (k === "flag") { if (s) assert.ok(s > 0 ? up && p > up.price : dn && p < dn.price, `flag ${p}`); continue; }   // its other end moves with the candle's own size
        assert.equal(s, up && p > up.price ? 1 : dn && p < dn.price ? -1 : 0, `${k} ${p} ${JSON.stringify(mine)}`); }
      list.forEach((t) => { seen++; kinds.add(t.rule); });
    }
  }
  assert.ok(seen > 100); assert.deepEqual([...kinds].sort(), ["day_range", "flag", "orb", "turtle55"]);
});
test("next levels: the reasons for waiting", () => {
  const at = (s: string) => Date.parse(s) / 1000;
  const f = { held: false, stopped: false, busy: [] as string[] }, t = [{ rule: "turtle55", name: "x", tf: "1h", side: 1 as const, price: 1, at: at("2026-12-29T15:00:00Z") }];
  assert.equal(nextView("GOLD", t, f, T).list.length, 1); assert.equal(nextView("GOLD", t, { ...f, busy: ["turtle55"] }, T).list.length, 0); assert.deepEqual(nextView("GOLD", t, { ...f, held: true }, T), { list: t, note: null, after: true });
  assert.match(nextView("GOLD", [], f, at("2026-12-25T12:00:00Z")).note!, /closed/); assert.match(nextView("GOLD", t, f, at("2026-12-29T21:30:00Z")).note!, /22:00/);
  assert.equal(nextView("GOLD", [{ ...t[0], at: at("2026-12-29T21:00:00Z") }], f, at("2026-12-29T20:30:00Z")).list.length, 0, "an hourly candle that closes at 22:00 is too late");
  assert.match(nextView("GOLD", t, f, at("2027-01-08T12:00:00Z")).note!, /Payrolls.*15:30/); assert.equal(nearest([{ ...t[0], price: 5 }, t[0]]).up!.price, 1);
});
