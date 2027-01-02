import assert from "node:assert/strict"; import { test } from "node:test";
import { nowOf, band, bandText, place, ladder, play, stepText, zones, almostText, bigText, argue, endCoach, hourText, nearText, budget, coachText, keepTrue, pools, roomLeft, sizeFor, stray, votes, weigh, weekDir, wide, type Coach, type In } from "../lib/coach";
const base: In = { rules: [{ rule: "flag", tf: "1h" }], side: -1, entry: 3557, stop: 3579, target: 3513, px: 3556, against: 0, news: null };
test("weight: proven and unopposed is full, each doubt halves it", () => {
  assert.equal(weigh(base).w, 1); assert.equal(weigh({ ...base, against: 2 }).w, 0.5);
  assert.equal(weigh({ ...base, rules: [{ rule: "two_shift_early", tf: "15m" }] }).w, 0.5);
  assert.equal(weigh({ ...base, rules: [{ rule: "two_shift_early", tf: "15m" }], against: 1 }).w, 0.25);
  assert.equal(weigh({ ...base, rules: [{ rule: "turtle55", tf: "1h" }] }).w, 0.25);   // its long gold test is just below zero (723 trades, -0.007R)
  assert.equal(weigh({ ...base, rules: [{ rule: "turtle55", tf: "4h", night: true }] }).w, 0.5);
});
test("hard stops: news, price ran away, price at the stop", () => {
  assert.equal(weigh({ ...base, news: "NFP" }).w, 0); assert.equal(weigh({ ...base, px: 3550 }).w, 0); assert.equal(weigh({ ...base, px: 3575 }).w, 0);
  assert.equal(weigh({ ...base, side: 1, stop: 3535, target: 3601, px: 3564 }).w, 0); assert.equal(weigh({ ...base, side: 1, stop: 3535, target: 3601, px: 3560 }).w, 1);
});
test("votes: only measured voters, not the rule itself", () => {
  const v = votes([{ strategy: "turtle55", timeframe: "4h", side: "sell" }, { strategy: "turtle55", timeframe: "1h", side: "sell" }, { strategy: "fib_pullback", timeframe: "1h", side: "buy" }, { strategy: "c_three", timeframe: "4h", side: "sell" }, { strategy: "inside_bar", timeframe: "15m", side: "buy" }], [{ rule: "turtle55", tf: "1h" }], -1);
  assert.equal(v.with.length, 1); assert.equal(v.against.length, 1);
});
test("size: rounded down, capped by a third of the room", () => {
  assert.deepEqual(budget(200, 0.5, 4000), { risk: 100, capped: false }); assert.deepEqual(budget(200, 1, 300), { risk: 100, capped: true }); assert.equal(budget(200, 1, -5).risk, 0); assert.equal(budget(200, 1, null).risk, 200);
  const z = sizeFor(100, 22, 90)!; assert.equal(z.lot, 0.05); assert.ok(z.loss <= 100);
  const g = { daily: { room: 3000 }, total: { room: 5000 } } as never; assert.deepEqual(roomLeft(g, [{ sym: "XAUUSD", side: "buy", lots: 1, sl: 3546, in: 3550 }, { sym: "BTCUSD", side: "buy", lots: 1, sl: 1, in: 2 }], 3556, 90), { room: 2100, bare: 1 });
});
test("pools: only untouched swings, nearest first", () => {
  const h = [1, 2, 9, 2, 1, 2, 6, 2, 1, 1, 1, 3, 1, 1], b = h.map((x, i) => ({ time: i, open: 100 + x, high: 100 + x, low: 99, close: 99.5, volume: 1 }));
  assert.deepEqual(pools(b, 100).above, [103, 106, 109]);
  b.push({ time: 99, open: 100, high: 104, low: 99, close: 99.5, volume: 1 }); assert.deepEqual(pools(b, 100).above, [106, 109]);
});
test("a sentence with an unknown number is dropped", () => {
  const f = JSON.stringify({ stop: 3579.4, level: 3557, at: "09:00", n: 17 });
  assert.deepEqual(stray("A stop 3 579,4, kerekítve 3579. A 9:00-s zárás 3557 alatt.", f), []); assert.deepEqual(stray("Cél 3500.", f), ["3500"]); assert.deepEqual(stray("Várj 10:15-ig.", f), ["10:15"]);
  assert.deepEqual(keepTrue("A stop 3579,4. A bankok 80 %-ban vesznek. Az ár gyenge.", f), { text: "A stop 3579,4. Az ár gyenge.", cut: 1 });
});
test("message: size, euros, no R, no link", () => {
  const c: Coach = { rules: base.rules, side: -1, entry: 3557, stop: 3579, target: 3513, code: { w: 0.5, why: ["Egy ellene."] }, w: 0.5, lot: 0.05, loss: 97, limit: 200, cur: "EUR", balance: 76191, room: 3800, capped: false, votes: { with: ["a"], against: ["b"] } };
  const t = coachText(c, 1798700000); assert.match(t, /0,05 lot/); assert.match(t, /−97 €/); assert.match(t, /Fél kockázattal vállalnám/); assert.match(t, /Nem befektetési tanács/); assert.doesNotMatch(t, /https?:|\dR\b/);
  assert.doesNotMatch(coachText({ ...c, w: 0 }, 1798700000), / lot/);
  assert.match(nearText(c, 3560, 1798700400), /3557,0 alatt zár/); assert.match(endCoach(c, { hits: 0, out: 3579, sum: -1 }), /−97 €/); assert.match(endCoach({ ...c, w: 0, loss: 0 }, { hits: 1, out: 1, sum: 1.9 }), /kihagytam volna, de nyert/);
  const z = { trends: [-1, -1, -1, 1], levels: [{ name: "előző napi mélypont", price: 3545 }], pools: { above: [3578], below: [3527, 3510] }, soon: null }, g = argue({ side: -1, entry: 3557, stop: 3579, target: 3513, votes: { with: ["a"], against: ["b"] } }, z);
  assert.equal(g.pro.length, 3); assert.equal(g.con.length, 3); assert.match(hourText({ px: 3565, names: ["órás", "4 órás", "napi", "heti"], z, near: null }, 1798700400), /Fölötte 3578,0 \(érintetlen csúcs\), alatta 3545,0/);
});
test("long view and the last stretch before the target", () => {
  const b = Array.from({ length: 60 }, (_, i) => { const c = 3700 - i * 3 + (i % 10 < 5 ? 0 : 14); return { time: i * 86400, open: c, high: c + 5, low: c - 5, close: c, volume: 1 }; }), t = bigText(b, 3540, [0, 0, -1, -1]);
  assert.match(t, /lefelé, a napi és a heti trend is esik/); assert.doesNotMatch(t, /NaN|undefined|Infinity/); assert.match(bigText(b, 3540, [0, 0, 1, -1]), /vegyes/);
  const c = { rules: [{ rule: "flag", tf: "1h" }], side: -1, entry: 3600, stop: 3640, target: 3500 } as never as Coach;
  assert.match(almostText(c, 3511)!, /Megvan 89,0 \$, a célig már csak 11,0 \$/); assert.equal(almostText(c, 3550), null); assert.equal(almostText(c, 3499), null);
});
test("zones: two turns at the same place make a zone, one does not", () => {
  const c = [50, 60, 70, 60, 50, 60, 70.1, 60, 40, 60, 65, 62, 60, 61, 60].map((x) => x + 3500), z = zones(c.map((x, i) => ({ time: i, open: x, high: x, low: x, close: x, volume: 1 })), 3560);
  assert.equal(z.above.length, 1); assert.equal(z.above[0].n, 2); assert.equal(z.below.length, 0);
});
test("ladder and play: his 3597 example", () => {
  const zz = (lo: number, hi: number) => ({ lo, hi, n: 2, last: 0 }), l = ladder({ side: -1, entry: 3597, stop: 3617, target: 3557 }, { above: [], below: [zz(3581, 3588), zz(3569, 3574), zz(3556, 3560), zz(3498, 3503)] });
  assert.deepEqual(l, [{ price: 3574, share: 50 }, { price: 3560, share: 30 }, { price: 3503, share: 20 }]);
  const c = { side: -1 as const, entry: 3597, stop: 3617, steps: l }, k = (high: number, low: number) => ({ high, low });
  assert.deepEqual(play(c, [k(3600, 3590), k(3618, 3590)]), { hits: 0, out: 3617, sum: -1 });
  const back = play(c, [k(3600, 3573), k(3598, 3580)]); assert.equal(back.hits, 1); assert.equal(back.out, 3597); assert.ok(Math.abs(back.sum - 0.575) < 1e-9);
  const two = play(c, [k(3600, 3573), k(3580, 3559), k(3575, 3560)]); assert.equal(two.out, 3574); assert.equal(two.hits, 2);
  assert.equal(play(c, [k(3600, 3500)]).hits, 3); assert.equal(play(c, [k(3600, 3590)]).out, null);
  assert.match(stepText({ ...c, rules: [{ rule: "flag", tf: "1h" }], loss: 100, cur: "EUR" } as never as Coach, 0), /50 % ki, a maradék 50 % stopja a belépőre \(3597,0\) megy. Eddig \+57 €/);
});
test("band: his morning, bodies 3562 and wicks 3557", () => {
  const k = (t: number, o: number, h: number, l: number, c: number) => ({ time: t * 900, open: o, high: h, low: l, close: c, volume: 1 }), pre = Array.from({ length: 60 }, (_, i) => k(i, 3400 + i * 2, 3405 + i * 2, 3397 + i * 2, 3402 + i * 2));
  const b = [...pre, k(60, 3570, 3578, 3566, 3575), k(61, 3575, 3579, 3570, 3572), k(62, 3572, 3574, 3562.5, 3563), k(63, 3563, 3566, 3557.2, 3565), k(64, 3565, 3571, 3563, 3568), k(65, 3568, 3570, 3563, 3564), k(66, 3564, 3566, 3562, 3562.4)];
  const x = band([...b, k(67, 3562, 3563, 3559, 3560)])!; assert.equal(x.n, 7); assert.deepEqual([x.lo, x.hi, x.bodyLo, x.bodyHi], [3557.2, 3579, 3562.4, 3575]);
  assert.equal(place(x, 3560), "lo1"); assert.equal(place(x, 3557), "lo2"); assert.equal(place(x, 3565), "in"); assert.equal(place(x, 3580), "hi2");
  assert.match(bandText(x, k(67, 3562, 3563, 3559, 3560), "in", { above: [], below: [] }).text, /első jel lefelé[\s\S]*zárás 3557,2 alatt, még 2,8/); assert.match(bandText(x, k(68, 3560, 3566, 3560, 3564), "lo1", { above: [], below: [] }).text, /visszazárt a sávba[\s\S]*egyelőre elbukott/);
  const zz = (lo: number, hi: number) => ({ lo, hi, n: 2, last: 0 }), w = nowOf({ px: 3560, at: 68 * 900 + 60, m15: b, z: { above: [zz(3581, 3588)], below: [zz(3532, 3535), zz(3498, 3503)] }, runs: [], near: null });
  assert.match(w.head, /Lefelé van közelebb a kitörés: 2,8 \$/); assert.match(w.lines[0], /3562,4 alatti zárás, megerősítés a 3557,2 alatti zárás[\s\S]*padló 3532–3535, az 22 \$ út, utána 3498–3503/); assert.match(w.lines[1], /^Fölfelé[\s\S]*plafon 3581–3588/); assert.deepEqual(w.rows.map((r) => r.p), [3581, 3579, 3575, 3562.4, 3560, 3557.2, 3535, 3503]);
});

test("another market: the opinion never goes above half risk, names the market and shows no lot", () => {
  const ref = () => [100, 0.2] as [number, number], w = weigh({ rules: [{ rule: "flag", tf: "1h" }], side: 1, entry: 100, stop: 90, target: 120, px: 100, against: 0, news: null, ref });
  assert.equal(w.w, 0.5); assert.match(w.why[0], /Ezen a piacon nem bizonyított: a teszt 100 kötésből 100 € kockázatra átlag \+20 € volt\./);
  assert.equal(weigh({ rules: [{ rule: "flag", tf: "1h" }], side: 1, entry: 100, stop: 90, target: 120, px: 100, against: 2, news: null, ref }).w, 0.25);
  const c = { rules: [{ rule: "flag", tf: "1h" }], side: 1, entry: 100, stop: 90, target: 120, code: { w: w.w, why: w.why }, w: w.w, lot: 0, loss: 0, limit: 0, cur: "", balance: null, room: null, capped: false, votes: { with: [], against: [] }, m: "ETH", name: "Ethereum" } as Coach, t = coachText(c, 1798725600);
  assert.match(t, /Coach · Ethereum VÉTEL/); assert.match(t, /<b>Fél kockázattal vállalnám<\/b>\n/); assert.doesNotMatch(t, /lot|legkisebb méret/);
  assert.match(endCoach(c, { hits: 0, out: 90, sum: -1 }), /Ethereum, lezárult: .*\nStop\. 100 € kockázatra, díj nélkül −100 € lett volna\./);
});

test("larger timeframes: a pierce of last week's low and back is noticed, and the day, week and month are placed", () => {
  const D = 86400, t0 = Math.floor(Date.UTC(2026, 11, 31) / 1000), d1 = Array.from({ length: 60 }, (_, i) => ({ time: t0 - (60 - i) * D, open: 100, high: 105, low: 95, close: 100, volume: 0 }));
  const h1 = Array.from({ length: 30 }, (_, i) => ({ time: t0 - 20 * 3600 + i * 3600, open: 100, high: 101, low: i === 25 ? 94 : 99, close: 100, volume: 0 })), w = wide(h1, h1, d1, 100, t0 + 10 * 3600);
  assert.deepEqual(w.rows.map((r) => r.name), ["Nap", "Hét", "Hónap"]); assert.equal(w.rows[0].lo, 94);
  assert.ok(w.notes.some((x) => /^Ma alá szúrt, de visszajött: .*mélypont, 95,0 \(a mai mélypont 94,0\)\.$/.test(x)), w.notes.join(" | "));
  assert.ok(w.hot[0].key.endsWith("2026-12-31"));
});
test("a rule that lost in its own test on this market gets a quarter at most, one that earned keeps its half", () => {
  const o = { rules: [{ rule: "turtle55", tf: "1h" }], side: -1 as const, entry: 47790, stop: 48532, target: 46308, px: 47790, against: 0, news: null };
  assert.equal(weigh({ ...o, ref: () => [270, -0.03] }).w, 0.25); assert.equal(weigh({ ...o, ref: () => [706, 0.04] }).w, 0.5);
  const z = { trends: [0, 0, 0, 0], levels: [], pools: { above: [], below: [] }, soon: null }, t = (target: number) => argue({ ...o, target, votes: { with: [], against: [] } }, z).con.some((x) => x.includes("1:2 alatt"));
  assert.equal(t(46308), false); assert.equal(t(46600), true);   // 1482 of 742 shows as 2, so it is not called short
});

test("gold: a signal against last week's direction is skipped, with it nothing changes", () => {
  const no = weigh({ ...base, week: 1 }); assert.equal(no.w, 0); assert.equal(no.stop, true); assert.match(no.why[0], /múlt hét emelkedve/);
  assert.equal(weigh({ ...base, week: -1 }).w, 1); assert.equal(weigh({ ...base, week: 0 }).w, 1); assert.equal(weigh(base).w, 1);
  const mon = 1798416000 + 4 * 86400 - 1798416000 % 604800, d = (i: number, open: number, close: number) => ({ time: mon - 7 * 86400 + i * 86400, open, close });   // a Monday 0:00 UTC
  assert.equal((mon - 4 * 86400) % 604800, 0);
  assert.equal(weekDir([d(0, 100, 101), d(1, 101, 99), d(4, 99, 103), d(7, 103, 90)], mon + 3600), 1);
  assert.equal(weekDir([d(0, 100, 101), d(4, 99, 97), d(7, 97, 120)], mon + 2 * 86400), -1); assert.equal(weekDir([d(7, 97, 120)], mon + 86400), 0);
});
