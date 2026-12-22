import { readFileSync, readdirSync, writeFileSync, existsSync } from "fs";
import { csv, uniq, lab, agg, stat, type Bar, type T } from "./bt";
const U = "/mnt/user-data/uploads/projects/mt5-quant-engine/research/", K = "/tmp/claude-0/s/837942895978/scratchpad/kl/";
const J = JSON.parse(readFileSync(U + "ideas_dec22/bars2.json", "utf8"));
const yb = (k: string): Bar[] => ((J[k] ?? []) as number[][]).map(([t, o, h, l, c, v]) => ({ time: t, open: o, high: h, low: l, close: c, volume: v || 1 })).filter((b) => b.high > b.low || b.volume > 1);
function kl(sym: string, tf: string): Bar[] { const m = new Map<number, Bar>();
  for (const f of readdirSync(K).filter((x) => x.startsWith(`${sym}-${tf}-`) && x.endsWith(".csv")).sort()) for (const line of readFileSync(K + f, "utf8").split("\n")) { const r = line.split(","); if (r.length < 10 || isNaN(+r[0])) continue; let t = +r[0]; t = t > 1e14 ? Math.floor(t / 1e6) : Math.floor(t / 1000); m.set(t, { time: t, open: +r[1], high: +r[2], low: +r[3], close: +r[4], volume: +r[5], buy: +r[9] }); }
  return [...m.values()].sort((a, b) => a.time - b.time); }
const all: T[] = []; const src: Record<string, string> = {};
const run = (sym: string, tf: string, b: Bar[], from: string) => { if (b.length < 600) return; const t = lab(b, sym, tf); all.push(...t); src[`${sym}|${tf}`] = `${from}, ${new Date(b[0].time * 1e3).toISOString().slice(0, 7)} → ${new Date(b.at(-1)!.time * 1e3).toISOString().slice(0, 7)}`; console.error(sym, tf, b.length, t.length); };
const g15 = uniq([...csv(U + "gold_entries/data/XAUUSD_M15.csv"), ...csv(U + "ideas_dec22/XAUUSD_M15.csv")]);
run("GOLD", "15m", g15, "bróker (MT5)"); run("GOLD", "1h", agg(g15, 3600), "bróker (MT5)"); run("GOLD", "4h", agg(g15, 14400), "bróker (MT5)");
const sf = "/home/claude/ideas/mt5/XAGUSD_M15.csv";
if (existsSync(sf)) { const s15 = uniq(csv(sf)); run("SILVER", "15m", s15, "bróker (MT5)"); run("SILVER", "1h", agg(s15, 3600), "bróker (MT5)"); run("SILVER", "4h", agg(s15, 14400), "bróker (MT5)"); }
else { run("SILVER", "15m", yb("SI=F|15m"), "Yahoo határidős"); run("SILVER", "1h", yb("SI=F|1h"), "Yahoo határidős"); run("SILVER", "4h", agg(yb("SI=F|1h"), 14400), "Yahoo határidős"); }
for (const [k, s] of [["BTC", "BTCUSDT"], ["ETH", "ETHUSDT"]]) { const a = kl(s, "15m"), h = kl(s, "1h"); run(k, "15m", a, "Binance"); run(k, "1h", h, "Binance"); run(k, "4h", agg(h, 14400), "Binance"); }
for (const k of ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD", "USDCHF", "NZDUSD", "USDMXN", "EURJPY", "GBPJPY"]) { const h = yb(`${k}=X|1h`); run(k, "1h", h, "Yahoo"); run(k, "4h", agg(h, 14400), "Yahoo"); }
run("EURUSD", "15m", yb("EURUSD=X|15m"), "Yahoo");
for (const k of ["NVDA", "V", "QQQ", "ANT"]) { run(k, "15m", yb(`${k}|15m`), "Yahoo"); run(k, "1h", yb(`${k}|1h`), "Yahoo"); }
const ref: Record<string, [number, number, number]> = {}; const by = new Map<string, number[]>();
for (const t of all) { const k = `${t.s}|${t.sym}|${t.tf}`; (by.get(k) ?? by.set(k, []).get(k)!).push(t.r); }
for (const [k, r] of by) { const s = stat(r); ref[k] = [s.n, +s.m.toFixed(3), +s.sd.toFixed(3)]; }
writeFileSync("/home/claude/ideas/ref.json", JSON.stringify({ ref, src }));
writeFileSync("/home/claude/ideas/reftrades.json", JSON.stringify(all.map((t) => [t.s, t.sym, t.tf, t.t, +t.r.toFixed(3)])));
const bs = new Map<string, number[]>(); for (const t of all) (bs.get(t.s) ?? bs.set(t.s, []).get(t.s)!).push(t.r);
console.log("stratégia          n     átlag    t"); for (const [k, r] of [...bs].sort((a, b) => stat(b[1]).m - stat(a[1]).m)) { const s = stat(r); console.log(k.padEnd(16), String(s.n).padStart(6), s.m.toFixed(3).padStart(8), s.t.toFixed(1).padStart(6)); }
console.log("cellák:", Object.keys(ref).length, "kötések:", all.length);
