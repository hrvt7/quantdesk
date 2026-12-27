import assert from "node:assert/strict";
import test from "node:test";
import { decode, moment, number, readTrades } from "../lib/behuzas";
import * as J from "../lib/naplo";
const mt5 = (c: string[]) => `<tr bgcolor="#FFFFFF" align="right">${c.slice(0, 4).map((x) => `<td>${x}</td>`).join("")}<td class="hidden" colspan="8"></td>${c.slice(4).map((x) => `<td class="mspt">${x}</td>`).join("")}</tr>`;
const page = `<html><table><tr><th>Name:</th><th><b>Teszt</b></th></tr><tr><th>Account:</th><th><b>1 (USD, Demo, Hedge)</b></th></tr><tr><th><b>Pozíciók</b></th></tr><tr><td><b>Idő</b></td></tr>
${mt5(["2026.07.01 10:00:00", "11", "XAUUSD", "buy", "0.50", "3 300.10", "3 290.00", "", "2026.07.01 12:00:00", "3 305.10", "-3.50", "0.00", "250.00"])}
${mt5(["2026.01.05 10:00:00", "12", "EURUSD", "sell", "1.00", "1.10000", "", "", "2026.01.05 10:20:00", "1.10100", "-7.00", "-1.20", "-100.00"])}
<tr><td>2026.01.05 10:00:00</td><td>99</td><td>EURUSD</td><td>sell</td><td>1.00 / 1.00</td><td>market</td><td></td><td></td><td>2026.01.05 10:00:00</td><td colspan="2">filled</td><td></td></tr></table></html>`;
test("MT5 report: any language, UTF-16, server time in winter and summer", () => {
  const b = new Uint8Array(2 + page.length * 2); b[0] = 0xff; b[1] = 0xfe; for (let i = 0; i < page.length; i++) { b[2 + i * 2] = page.charCodeAt(i) & 255; b[3 + i * 2] = page.charCodeAt(i) >> 8; }
  const r = readTrades(decode(b.buffer), "szerver"); assert.equal(r.kind, "MT5"); assert.equal(r.cur, "USD"); assert.equal(r.trades.length, 2);
  const [w, s] = r.trades; assert.equal(w.open, "2026-01-05T08:00:00.000Z"); assert.equal(s.open, "2026-07-01T07:00:00.000Z");
  assert.deepEqual([s.side, s.lots, s.in, s.out, s.sl, s.tp, J.net(s)], ["buy", 0.5, 3300.1, 3305.1, 3290, undefined, 246.5]); assert.equal(J.net(w), -108.2);
});
test("MT4 report and CSV files of different shapes", () => {
  const four = `<table><tr>${["7", "2026.01.05 10:00", "sell", "0.10", "eurusd", "1.10", "1.11", "1.09", "2026.01.05 11:00", "1.095", "-0.70", "0.00", "0.00", "50.00"].map((x) => `<td>${x}</td>`).join("")}</tr></table>`;
  const m = readTrades(four, "utc"); assert.equal(m.kind, "MT4"); assert.equal(J.net(m.trades[0]), 49.3);
  const ftmo = "Ticket;Open;Type;Volume;Symbol;Price;SL;TP;Close;Price;Swap;Commissions;Profit;Pips\n5;2026-01-05 10:00:00;buy;1,6;BTCUSD;49207,05;48899,7;0;2026-01-05 11:00:00;49281,91;0;-47,85;111,11;74\n";
  const f = readTrades(ftmo, "magyar").trades[0]; assert.deepEqual([f.open, f.in, f.out, f.sl, f.tp, f.fee, f.pnl], ["2026-01-05T09:00:00.000Z", 49207.05, 49281.91, 48899.7, undefined, -47.85, 111.11]);
  const plain = 'Symbol,Side,Entry Time,Exit Time,Entry Price,Exit Price,Quantity,PnL (USD),Fees\n"NQ, mini",Long,2026-01-05T15:30:00Z,2026-01-05T15:40:00Z,"21,000.25","21,010.25",1,"$1,200.50",(4.20)\nNQ,Long,2026-01-05T15:50:00Z,,21000,,1,,\n';
  const g = readTrades(plain, "szerver"); assert.equal(g.trades.length, 1); assert.equal(g.skipped, 1); assert.equal(g.cur, "USD"); assert.deepEqual([g.trades[0].sym, g.trades[0].in, g.trades[0].pnl, g.trades[0].fee, g.trades[0].open], ["NQ, mini", 21000.25, 1200.5, -4.2, "2026-01-05T15:30:00.000Z"]);
  const five = "Time\tPosition\tSymbol\tType\tVolume\tPrice\tS / L\tT / P\tTime\tPrice\tCommission\tSwap\tProfit\n2026.01.05 10:00:00\t1\tXAUUSD\tbuy\t1\t10\t9\t12\t2026.01.05 11:00:00\t11\t0\t0\t5\n"; const h = readTrades(five, "utc").trades[0]; assert.deepEqual([h.close, h.out, h.sl], ["2026-01-05T11:00:00.000Z", 11, 9]);
});
test("what cannot be read says so", () => {
  assert.match(readTrades("a,b\n1,2", "utc").error!, /fejlécet/); assert.match(readTrades("Symbol,Side,Open Time,Entry Price,Profit\nX,buy,2026-01-05,1,2", "utc").error!, /zárás ideje, záróár/); assert.match(readTrades("<table><tr><td>x</td></tr></table>", "utc").error!, /lezárt kötést/);
  assert.equal(number("1.234,56"), 1234.56); assert.equal(number("−12,5"), -12.5); assert.equal(number("–"), null); assert.equal(moment("12/27/2026 14:05", "UTC"), "2026-12-27T14:05:00.000Z"); assert.equal(moment("05.12.2026 14:05", "UTC"), "2026-12-05T14:05:00.000Z"); assert.equal(moment("2026.13.40 10:00", "UTC"), null);
});
test("the quick habit scan gives what the plain definition gives, and five thousand trades take no time", () => {
  let z = 7; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647, S = { limit: 50, cool: 30 };
  const make = (n: number): J.Trade[] => { let a = Date.parse("2026-01-05T00:00:00Z"); return Array.from({ length: n }, (_, i) => { a += Math.floor(rnd() * 3600e3) + 1000; return { id: `${i}`, sym: rnd() < 0.5 ? "A" : "B", side: rnd() < 0.5 ? "buy" as const : "sell" as const, lots: 1 + Math.floor(rnd() * 3), open: new Date(a).toISOString(), close: rnd() < 0.95 ? new Date(a + 1000 + Math.floor(rnd() * 7200e3) + i).toISOString() : undefined, in: 100 + rnd() * 10, out: 100, sl: rnd() < 0.8 ? 90 : undefined, pnl: (rnd() - 0.55) * 200 }; }); };
  const ts = make(400), got = J.flags(ts, {}, S), ms = Date.parse;
  for (const t of ts) {
    const w = new Set<string>(), b = ts.filter((x) => x !== t && ms(x.open) <= ms(t.open)), last = b.filter((x) => x.close && ms(x.close) <= ms(t.open)).sort((x, y) => ms(y.close!) - ms(x.close!))[0];
    if (last && J.net(last) < 0) { if (ms(t.open) - ms(last.close!) < 30 * 60e3) w.add("bosszu"); if (last.sym === t.sym && t.lots >= 1.5 * last.lots) w.add("lot_no"); }
    if (t.close && J.net(t) < -50) w.add("tul_nagy"); if (!t.sl) w.add("nincs_stop"); const d = t.side === "buy" ? 1 : -1; if (b.some((x) => x.sym === t.sym && x.side === t.side && (!x.close || ms(x.close) > ms(t.open)) && d * (t.in - x.in) < 0)) w.add("ratoltes");
    assert.deepEqual([...got.get(t.id)!].sort(), [...w].sort(), t.id);
  }
  const big = make(5000), at = performance.now(); J.habits(big, {}, S); J.briefing(big, Date.now()); J.discipline(big, {}, S); assert.ok(performance.now() - at < 1500);
  assert.equal([...J.flags(ts, {}, { ...S, noStops: true }).values()].some((f) => f.has("nincs_stop")), false);
});
test("Budapest day and hour match the calendar in every hour of a year", () => {
  for (let t = Date.parse("2026-01-01T00:30:00Z"); t < Date.parse("2027-01-02T00:00:00Z"); t += 36e5) { const i = new Date(t).toISOString(); assert.equal(J.dayOf(i), new Date(t).toLocaleDateString("sv-SE", { timeZone: "Europe/Budapest" })); assert.equal(J.hourOf(i), +new Date(t).toLocaleString("en-GB", { timeZone: "Europe/Budapest", hour: "2-digit", hour12: false }) % 24); }
});
