// Quick in-app backtester used by the analyst: rule trades vs. random entries on the same bars.
import { loadBars, type Bar, type TF } from "./market";
import { detect, ibsSignals } from "./patterns";
import { absorptionSignals } from "./orderflow";

export type Rule = "ibs" | "trendline" | "choch" | "bos" | "triangle" | "prevday_breakout" | "absorption" | "choch_breakout";

const REST = "https://data-api.binance.vision/api/v3/klines";
const MS: Record<string, number> = { "1m": 6e4, "5m": 3e5, "15m": 9e5, "1h": 36e5, "4h": 144e5, "1d": 864e5, "1w": 6048e5, "1M": 2592e6 };

export async function history(symbol: string, tf: TF, bars: number): Promise<Bar[]> {
  if (symbol.startsWith("OKX:")) return loadBars(symbol, tf, bars);   // silver comes from OKX, not Binance
  const out: Bar[] = [];
  let end = Date.now();
  while (out.length < bars) {
    const r = await fetch(`${REST}?symbol=${symbol}&interval=${tf}&limit=1000&endTime=${end}`, { cache: "no-store" });
    if (!r.ok) throw new Error(`adat: ${r.status}`);
    const rows = (await r.json()) as unknown[][];
    if (!rows.length) break;
    const chunk = rows.map((k) => ({ time: Math.floor(Number(k[0]) / 1000), open: +(k[1] as string), high: +(k[2] as string), low: +(k[3] as string), close: +(k[4] as string), volume: +(k[5] as string), buy: +(k[9] as string) }));
    out.unshift(...chunk);
    end = Number(rows[0][0]) - MS[tf];
    if (rows.length < 1000) break;
  }
  const seen = new Set<number>();
  return out.filter((b) => (seen.has(b.time) ? false : (seen.add(b.time), true))).slice(-bars);
}

function atr(bars: Bar[], n = 14) {
  const out: number[] = new Array(bars.length).fill(NaN);
  let s = 0;
  for (let i = 0; i < bars.length; i++) {
    const pc = i ? bars[i - 1].close : bars[i].close;
    const tr = Math.max(bars[i].high - bars[i].low, Math.abs(bars[i].high - pc), Math.abs(bars[i].low - pc));
    s += tr; if (i >= n) {
      const pc2 = i - n ? bars[i - n - 1].close : bars[i - n].close;
      s -= Math.max(bars[i - n].high - bars[i - n].low, Math.abs(bars[i - n].high - pc2), Math.abs(bars[i - n].low - pc2));
    }
    if (i >= n - 1) out[i] = s / n;
  }
  return out;
}

type Entry = { t: number; side: 1 | -1 };

/** The ETH demo setup as a rule: a trendline or triangle breakout in the direction of a CHoCH that happened within the last `win` bars. */
export function chochBreakout(bars: Bar[], win = 24) {
  const sigs = detect(bars).sigs;
  const out: { t: number; time: number; side: 1 | -1; pattern: string }[] = [];
  for (const s of sigs) {
    if (s.pattern !== "Trendvonal" && s.pattern !== "Háromszög") continue;
    const ch = sigs.find((c) => c.pattern === "CHoCH" && c.side === s.side && c.t <= s.t && s.t - c.t <= win);
    if (ch && !out.some((o) => o.t === s.t)) out.push({ t: s.t, time: s.time, side: s.side, pattern: s.pattern });
  }
  return out;
}

function entries(rule: Rule, bars: Bar[]): Entry[] {
  if (["trendline", "choch", "bos", "triangle"].includes(rule)) {
    const map: Record<string, string> = { trendline: "Trendvonal", choch: "CHoCH", bos: "BOS", triangle: "Háromszög" };
    return detect(bars).sigs.filter((s) => s.pattern === map[rule]).map((s) => ({ t: s.t, side: s.side }));
  }
  if (rule === "choch_breakout") return chochBreakout(bars).map((s) => ({ t: s.t, side: s.side }));
  if (rule === "absorption") return absorptionSignals(bars).map((s) => ({ t: s.i, side: s.side }));
  if (rule === "ibs") {
    const idx = new Map(bars.map((b, i) => [b.time, i]));
    return ibsSignals(bars).out.filter((s) => s.kind === "buy").map((s) => ({ t: idx.get(s.time)!, side: 1 as const }));
  }
  // previous-day breakout (first close beyond yesterday's high/low), intraday bars
  const out: Entry[] = [];
  const day = (t: number) => Math.floor(t / 86400);
  let curDay = -1, prevH = NaN, prevL = NaN, dayH = -Infinity, dayL = Infinity, fired = false;
  bars.forEach((b, i) => {
    const d = day(b.time);
    if (d !== curDay) { prevH = dayH; prevL = dayL; dayH = -Infinity; dayL = Infinity; curDay = d; fired = false; }
    if (!fired && isFinite(prevH)) {
      if (b.close > prevH) { out.push({ t: i, side: 1 }); fired = true; }
      else if (b.close < prevL) { out.push({ t: i, side: -1 }); fired = true; }
    }
    dayH = Math.max(dayH, b.high); dayL = Math.min(dayL, b.low);
  });
  return out;
}

function simulate(bars: Bar[], a: number[], t: number, side: 1 | -1, stopAtr: number, rr: number, hold: number, ibsExit: boolean, costPct: number) {
  const e = bars[t].close, risk = stopAtr * a[t];
  if (!(risk > 0)) return null;
  const stop = e - side * risk, tgt = e + side * rr * risk;
  const end = Math.min(t + hold, bars.length - 1);
  let exit = bars[end].close, bi = end;
  for (let b = t + 1; b <= end; b++) {
    const x = bars[b];
    if (side > 0 ? x.low <= stop : x.high >= stop) { exit = stop; bi = b; break; }
    if (!ibsExit && (side > 0 ? x.high >= tgt : x.low <= tgt)) { exit = tgt; bi = b; break; }
    if (ibsExit) { const ibs = x.high !== x.low ? (x.close - x.low) / (x.high - x.low) : 0.5; if (ibs > 0.5) { exit = x.close; bi = b; break; } }
  }
  return { r: (side * (exit - e)) / risk - (costPct / 100) * e / risk, end: bi };
}

export function runBacktest(bars: Bar[], rule: Rule, opts: { stopAtr?: number; rr?: number; hold?: number; costPct?: number } = {}) {
  const stopAtr = opts.stopAtr ?? (rule === "ibs" ? 4 : 1), rr = opts.rr ?? 2, hold = opts.hold ?? 60, costPct = opts.costPct ?? 0.05;
  const a = atr(bars);
  const ibsExit = rule === "ibs";
  const ents = entries(rule, bars).filter((x) => x.t > 20 && x.t < bars.length - 2);
  const trades: { time: number; side: number; r: number }[] = [];
  let busy = -1;
  for (const en of ents) {
    if (en.t <= busy) continue;
    const s = simulate(bars, a, en.t, en.side, stopAtr, rr, hold, ibsExit, costPct);
    if (!s) continue;
    busy = s.end;
    trades.push({ time: bars[en.t].time, side: en.side, r: s.r });
  }
  const mean = (x: number[]) => (x.length ? x.reduce((p, c) => p + c, 0) / x.length : 0);
  const rs = trades.map((t) => t.r);
  // random-entry null with the same count and direction mix
  const N = 400, nulls: number[] = [];
  let seed = 20261220;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let k = 0; k < N && trades.length; k++) {
    const rr2: number[] = [];
    for (const tr of trades) {
      const t = 20 + Math.floor(rnd() * (bars.length - 22));
      const s = simulate(bars, a, t, tr.side as 1 | -1, stopAtr, rr, hold, ibsExit, costPct);
      if (s) rr2.push(s.r);
    }
    nulls.push(mean(rr2));
  }
  const m = mean(rs);
  const p = nulls.length ? nulls.filter((x) => x >= m).length / nulls.length : 1;
  const half = Math.floor(trades.length / 2);
  let eq = 0, peak = 0, dd = 0;
  for (const r of rs) { eq += r; peak = Math.max(peak, eq); dd = Math.min(dd, eq - peak); }
  return {
    rule, bars: bars.length, from: new Date(bars[0].time * 1000).toISOString().slice(0, 10), to: new Date(bars[bars.length - 1].time * 1000).toISOString().slice(0, 10),
    trades: trades.length, mean_r: +m.toFixed(3), win_rate: trades.length ? +(rs.filter((r) => r > 0).length / rs.length).toFixed(3) : 0,
    total_r: +rs.reduce((p, c) => p + c, 0).toFixed(2), max_drawdown_r: +dd.toFixed(2),
    first_half_mean_r: +mean(rs.slice(0, half)).toFixed(3), second_half_mean_r: +mean(rs.slice(half)).toFixed(3),
    random_entry_mean_r: +mean(nulls).toFixed(3), p_vs_random: +p.toFixed(3),
    settings: { stopAtr, rr: ibsExit ? "IBS>0.5 exit" : rr, hold, costPct },
    note: "Gyors teszt a böngésző adatforrásán (Binance). Nem előregisztrált; csak ötletszűrésre. Komoly döntéshez a Macen futó előregisztrált teszt kell.",
    last_trades: trades.slice(-8).map((t) => ({ time: new Date(t.time * 1000).toISOString().slice(0, 16), side: t.side > 0 ? "buy" : "sell", r: +t.r.toFixed(2) })),
  };
}
