import test from "node:test";
import assert from "node:assert/strict";
import type { Bar } from "../lib/market";
import { analyse, confirm, events, fill, position, quarters, swings, type Flow, type Note } from "../lib/elemzes";
import { weekend } from "../lib/elemzes-adat";

const T0 = 1798500000 - (1798500000 % 900), NOW = (T0 + 300 * 300) * 1000;
/** 300 closed five-minute candles along a path; each candle one unit tall around its close. */
const bars = (path: (i: number) => number, vol: (i: number) => number = () => 100): Bar[] => Array.from({ length: 300 }, (_, i) => { const c = path(i), o = i ? path(i - 1) : c; return { time: T0 + i * 300, open: o, high: Math.max(o, c) + 0.5, low: Math.min(o, c) - 0.5, close: c, volume: vol(i) }; });
const flat = (i: number) => 100 + Math.sin(i / 7) * 2;
const flow = (b: Bar[], last: (i: number) => [number, number]): Flow[] => b.map((x, i) => { const [buy, sell] = i >= 296 ? last(i) : [50, 50]; return { t: x.time, buy, sell }; });
const ids = (n: Note) => [...n.up, ...n.dn, ...n.obs].map((r) => `${r.id}:${r.side}`);

test("quarter-hour candles are built from whole groups of three only", () => {
  const b = bars(flat).slice(1, 9), q = quarters(b); assert.equal(q.length, 2); assert.equal(q[0].time, T0 + 900); assert.equal(q[0].volume, 300);
});
test("a turning point needs four lower candles on both sides", () => {
  const b = bars((i) => 100 - Math.abs(i - 150) * 0.3).slice(140, 161), s = swings(b); assert.deepEqual(s.hi.map((x) => x.p), [100.5]); assert.equal(s.lo.length, 0);
});
test("buyers hitting the market while the price slips are called absorbed, and only on a market that is not thin", () => {
  const b = bars((i) => (i < 296 ? flat(i) : flat(295) - (i - 295) * 0.4)), busy = analyse({ k: "GOLD", now: NOW, bars: b, flow: flow(b, () => [150, 50]) });
  assert.ok(ids(busy).includes("absorb:-1")); assert.match(busy.dn.find((r) => r.id === "absorb")!.t, /3,0 vétel jutott 1 eladásra/);
  const thin = analyse({ k: "GOLD", now: NOW, bars: b, flow: flow(b, () => [15, 5]) }); assert.ok(thin.thin); assert.ok(!ids(thin).includes("absorb:-1"));
  const with_ = analyse({ k: "GOLD", now: NOW, bars: bars((i) => (i < 296 ? flat(i) : flat(295) + (i - 295) * 0.4)), flow: flow(b, () => [150, 50]) }); assert.ok(!ids(with_).some((x) => x.startsWith("absorb")));
});
test("the mirror: sellers hitting a rising market are absorbed sellers", () => {
  const b = bars((i) => (i < 296 ? flat(i) : flat(295) + (i - 295) * 0.4)); assert.ok(ids(analyse({ k: "GOLD", now: NOW, bars: b, flow: flow(b, () => [40, 120]) })).includes("absorb:1"));
});
test("a jump over the six-hour high that falls back is a false break, one that stands is a break", () => {
  const fake = bars((i) => (i === 292 ? 106 : i > 292 ? 100 : flat(i))), f = analyse({ k: "GOLD", now: NOW, bars: fake }); assert.ok(ids(f).includes("fake:-1")); assert.ok(!ids(f).some((x) => x.startsWith("break")));
  const real = bars((i) => (i >= 297 ? 106 + (i - 297) : flat(i))), r = analyse({ k: "GOLD", now: NOW, bars: real }); assert.ok(ids(r).includes("break:1")); assert.ok(!ids(r).some((x) => x.startsWith("fake")));
});
test("open interest takes a side only when it grows with the move", () => {
  const b = bars((i) => (i < 288 ? flat(i) : flat(287) - (i - 287) * 0.5)), oi = (d: number) => b.slice(-20).map((x, i) => ({ t: x.time, v: 1000 + i * d }));
  assert.ok(ids(analyse({ k: "GOLD", now: NOW, bars: b, oi: oi(1) })).includes("oi:-1")); assert.ok(ids(analyse({ k: "GOLD", now: NOW, bars: b, oi: oi(-1) })).includes("oi:0")); assert.ok(!ids(analyse({ k: "GOLD", now: NOW, bars: b, oi: oi(0.01) })).some((x) => x.startsWith("oi")));
});
test("the lean needs more than one signal, and the events are what the self-check counts", () => {
  const b = bars((i) => (i < 288 ? flat(i) : flat(287) - (i - 287) * 0.5)), n = analyse({ k: "GOLD", now: NOW, bars: b, oi: b.slice(-20).map((x, i) => ({ t: x.time, v: 1000 + i })), rel: [{ key: "SILVER", up: "Az ezüst is emelkedik", dn: "Az ezüst is esik", ch: -0.4, z: -2 }] });
  assert.equal(n.lean, -1); assert.ok(n.score <= -1.5); assert.ok(events(n).some((e) => e.key === "lean" && e.side === -1)); assert.ok(events(n).some((e) => e.key === "rel:SILVER" && e.side === -1)); assert.match(n.dn.find((r) => r.id === "rel:SILVER")!.t, /Az ezüst is esik \(fél óra alatt −0,40%\)/);
  assert.equal(analyse({ k: "GOLD", now: NOW, bars: bars(flat) }).lean, 0);
});
test("prices move to the drawn feed with the shift, sentences keep placeholders", () => {
  const b = bars(flat), a = analyse({ k: "BTC", now: NOW, bars: b }), z = analyse({ k: "BTC", now: NOW, bars: b, shift: 10 }); assert.equal(z.px, a.px + 10); assert.equal(z.ceil!.p, a.ceil!.p + 10); assert.equal(z.floor!.p, a.floor!.p + 10);
  const c = confirm(z); assert.match(c.t, /\{0\}.*\{1\}/); assert.equal(fill("Fölötte {0}, alatta {1}, {2}", [1, 2], (x) => `<${x}>`), "Fölötte <1>, alatta <2>, –");
});
test("a closed or stale market gives no reading", () => {
  const b = bars(flat); assert.ok(analyse({ k: "GOLD", now: NOW, bars: b, shut: true }).shut); const late = analyse({ k: "GOLD", now: NOW + 3600e3, bars: b }); assert.ok(late.shut); assert.equal(late.up.length + late.dn.length + late.obs.length, 0);
  assert.equal(weekend(Date.parse("2026-12-25T23:30:00+01:00")), true); assert.equal(weekend(Date.parse("2026-12-25T22:30:00+01:00")), false); assert.equal(weekend(Date.parse("2026-12-27T23:59:00+01:00")), true); assert.equal(weekend(Date.parse("2026-12-28T00:30:00+01:00")), false);
});
test("the trader's own trade is read against the picture at the broker's price", () => {
  const n = { k: "GOLD", at: NOW, px: 3594, lean: -1, score: -2, up: [], dn: [], obs: [], ceil: { p: 3603, n: 2 }, floor: { p: 3590, n: 1 }, levels: [{ p: 3606, side: 1, what: "" }, { p: 3603, side: 1, what: "" }, { p: 3590, side: -1, what: "" }], flow: true, thin: false, shut: false } as Note, f = (x: number) => x.toFixed(1);
  const l = position(n, [{ side: "buy", lots: 5, in: 3589.17, sl: 3585.84, tp: 3618 }], -5.5, f);
  assert.match(l[0], /ellen mutat \(vétel\)/); assert.match(l[1], /A stopod \(3585\.8\) a legközelebbi alj \(3584\.5\) fölött van/); assert.match(l[2], /A célodig \(3618\.0\) 2 szint áll útban: 3597\.5, 3600\.5\./);
  assert.match(position(n, [{ side: "buy", lots: 5, in: 3589, sl: 3583 }], -5.5, f)[1], /alatt van\.$/); assert.match(position(n, [{ side: "sell", lots: 1, in: 3600 }, { side: "sell", lots: 1, in: 3601, sl: 3610 }], -5.5, f)[1], /^1 kötésen nincs stop\./);
  assert.equal(position(n, [{ side: "buy", lots: 1, in: 1 }, { side: "sell", lots: 1, in: 1 }], 0, f).length, 1); assert.equal(position(n, [], 0, f).length, 0);
});
