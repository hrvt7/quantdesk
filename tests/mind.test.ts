import assert from "node:assert/strict";
import test from "node:test";
import { MIND, argument, desk, unargued } from "../lib/mind";
const ok = { context: "A 4 órás kép emelkedik, az ár a tegnapi sáv felső harmadában áll.", thesis: "Lezárt 1 órás gyertya a 3650-es ellenállás fölött, a short stopok felette lehetnek.", against: "A 3668-as csúcs csak 18 dollárra van, onnan kétszer visszafordult.", invalidation: "3641 alatt téves, mert ott visszatér a sávba." };
test("an open needs a full argument with a price", () => {
  assert.equal(unargued(ok), null); assert.match(unargued({ ...ok, against: "" })!, /ellenérv/); assert.match(unargued({ ...ok, thesis: "jó" })!, /tézis/);
  assert.match(unargued({ ...ok, invalidation: "Ha visszatér a korábbi sávba." })!, /nincs ár/); assert.match(unargued({ ...ok, against: ok.thesis })!, /ismétli/); assert.match(unargued({})!, /helyzet/);
  assert.match(argument(ok), /^Tézis: .* \| Ellene: .* \| Téves, ha: .* \| Helyzet: /);
});
test("nine steps, no news claims, a sensible length", () => { for (let i = 1; i <= 9; i++) assert.ok(MIND.includes(`\n${i}. `)); assert.ok(MIND.split(/\s+/).length < 1300); });
const bar = (t: number, c: number, v = 100) => ({ time: t, open: c, close: c, high: c + 5, low: c - 5, volume: v }), now = Date.parse("2026-12-23T10:00:00Z") / 1000, row = (n: number, s: number) => Array.from({ length: n }, (_, i) => bar(now - (n - i) * s, 3600));
test("the desk: relative volume, yesterday's range, costs, open trades", () => {
  const m15 = row(100, 900); m15[99].volume = 250; const d1 = row(55, 86400);
  const x = desk({ symbol: "GOLD", price: 3603, digits: 2, now, m15, h1: row(100, 3600), d1, atr: { "15m": 4, "1h": 9, "4h": 20 }, open: [{ id: "SB-GOLD-1", symbol: "GOLD", side: "buy", timeframe: "15m", entry: 3600, stop: 3590, target: 3620, opened_at: "", upnl: 12.4 }] });
  assert.equal(x.volume_vs_previous_20.last_5_candles_15m.at(-1), 2.5); assert.equal(x.daily!.position_in_yesterdays_range_pct, 80); assert.equal(x.daily!.vs_50_day_average, "felette"); assert.ok(x.open_sessions.includes("London"));
  assert.ok(x.cost_pct_of_risk_at_1_atr_stop["15m"]! > x.cost_pct_of_risk_at_1_atr_stop["4h"]!); assert.equal(x.open_positions[0].by, "fix szabály");
  assert.equal(desk({ symbol: "GOLD", price: 3603, digits: 2, now, m15, h1: m15, d1: [], atr: { "15m": 4, "1h": 9, "4h": 0 }, open: [] }).daily, null);
});
