import assert from "node:assert/strict";
import { test } from "node:test";
import { nearest, RULES } from "../lib/kozel";
import type { Bar } from "../lib/market";
import { prepare, signal } from "../lib/scalp";

// a slow random walk with a fixed seed
const walk = (n: number, sec: number, end: number, step: number): Bar[] => { let s = 7, p = 3500; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647) - 0.5; return Array.from({ length: n }, (_, i) => { const o = p; p += r() * step; return { time: end - (n - 1 - i) * sec, open: o, close: p, high: Math.max(o, p) + step * 0.2, low: Math.min(o, p) - step * 0.2, volume: 1 }; }); };
const end = Date.UTC(2026, 11, 29, 12) / 1000, bars = { "15m": walk(600, 900, end, 6), "1h": walk(600, 3600, end, 12), "4h": walk(500, 14400, end, 25) };

test("every given price really makes its rule signal, and one step nearer does not", () => {
  const out = nearest(bars, [1, 1, 1, 1]); assert.equal(out.length, RULES.length); let seen = 0;
  for (const x of out) {
    if (!x.hit || x.rule.key === "ema_chase" || x.rule.key === "early_range") continue; seen++;
    const all = bars[x.rule.tf], cur = all[all.length - 1], at = (p: number) => { const b = [...all.slice(-300, -1), { ...cur, close: p, high: Math.max(cur.high, p), low: Math.min(cur.low, p) }]; return signal(x.rule.key as "flag", prepare(b), b.length - 1)?.side; };
    assert.equal(at(x.hit.price), x.hit.side, x.rule.name); if (x.hit.price !== cur.close) assert.notEqual(at(x.hit.price + (x.hit.price > cur.close ? -0.3 : 0.3)), x.hit.side, x.rule.name);
  }
  assert.ok(seen >= 3);
});
test("the night-range rules stay silent outside 8:00-16:00", () => {
  const e = Date.UTC(2026, 11, 29, 20) / 1000, out = nearest({ ...bars, "15m": walk(600, 900, e, 6) }, [1, 1, 1, 1]);
  assert.ok(out.filter((x) => x.rule.key === "day_range" || x.rule.key === "early_range").every((x) => !x.hit));
});
