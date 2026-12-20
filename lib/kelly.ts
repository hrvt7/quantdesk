/** Risk sizing from closed trades: Kelly fraction on the real R distribution plus a Monte Carlo of drawdowns. */
export type KellyOut = {
  n: number; win: number; avgWin: number; avgLoss: number; exp: number; expLow: number;
  kelly: number; half: number; enough: boolean; proven: boolean;
  mc: { risk: number; medRet: number; dd95: number; ruin: number }[];
};

export const MIN_TRADES = 30;

/** Fraction f (per-trade risk) that maximises mean log growth over the observed R outcomes. */
function optimalF(rs: number[]) {
  let best = 0, bestG = 0;
  for (let f = 0.0025; f <= 0.5; f += 0.0025) {
    let g = 0, ok = true;
    for (const r of rs) { const x = 1 + f * r; if (x <= 0) { ok = false; break; } g += Math.log(x); }
    if (!ok) break;
    if (g > bestG) { bestG = g; best = f; }
  }
  return best;
}

/** Bootstrap the trade sequence: `runs` paths of `len` trades at a fixed per-trade risk. */
function monteCarlo(rs: number[], risk: number, len = 100, runs = 2000) {
  const fin: number[] = [], dds: number[] = [];
  let ruin = 0;
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < runs; i++) {
    let eq = 1, peak = 1, dd = 0;
    for (let k = 0; k < len; k++) {
      eq *= Math.max(0, 1 + risk * rs[Math.floor(rnd() * rs.length)]);
      if (eq > peak) peak = eq;
      dd = Math.max(dd, 1 - eq / peak);
    }
    if (eq < 0.5) ruin++;
    fin.push(eq); dds.push(dd);
  }
  fin.sort((a, b) => a - b); dds.sort((a, b) => a - b);
  return { risk, medRet: fin[Math.floor(runs / 2)] - 1, dd95: dds[Math.floor(runs * 0.95)], ruin: ruin / runs };
}

export function kelly(rs: number[], currentRisk: number): KellyOut {
  const n = rs.length;
  const wins = rs.filter((r) => r > 0), losses = rs.filter((r) => r <= 0);
  const mean = n ? rs.reduce((s, r) => s + r, 0) / n : 0;
  const sd = n > 1 ? Math.sqrt(rs.reduce((s, r) => s + (r - mean) ** 2, 0) / (n - 1)) : 0;
  const expLow = n > 1 ? mean - 1.645 * sd / Math.sqrt(n) : -1; // one-sided 95% lower bound
  const k = n ? optimalF(rs) : 0;
  const risks = [...new Set([currentRisk, k / 2, k].filter((x) => x > 0).map((x) => +x.toFixed(4)))].sort((a, b) => a - b);
  return {
    n, win: n ? wins.length / n : 0,
    avgWin: wins.length ? wins.reduce((s, r) => s + r, 0) / wins.length : 0,
    avgLoss: losses.length ? losses.reduce((s, r) => s + r, 0) / losses.length : 0,
    exp: mean, expLow, kelly: k, half: k / 2,
    enough: n >= MIN_TRADES, proven: n >= MIN_TRADES && expLow > 0,
    mc: n >= 5 ? risks.map((r) => monteCarlo(rs, r)) : [],
  };
}
