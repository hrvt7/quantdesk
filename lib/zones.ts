// Weekly supply / demand zones from daily bars: a weekly swing high (low) with k weeks on each side, from which price moved
// away at least `away` × weekly ATR within 4 weeks. The zone is the top (bottom) half weekly ATR of that swing.
// Dec 21 test (daily data, BTC/ETH since 2017, gold since 2020, swap included): first retest → fade, 2R target:
// 72 parameter sets, only one above zero (+0.01R), median −0.28R. Kept in the lab and on the chart for measurement and reading.
type B = { time: number; open: number; high: number; low: number; close: number };
export type Zone = { kind: 1 | -1; top: number; bot: number; from: number; ready: number; touched: number | null };

export function weeklyZones(daily: B[], k = 2, away = 2, depth = 0.5): Zone[] {
  const W: { t: number; i: number; h: number; l: number; c: number }[] = [];
  for (let i = 0; i < daily.length; i++) {
    const b = daily[i], wk = Math.floor((Math.floor(b.time / 86400) + 3) / 7), last = W[W.length - 1];
    if (!last || Math.floor((Math.floor(last.t / 86400) + 3) / 7) !== wk) W.push({ t: b.time, i, h: b.high, l: b.low, c: b.close });
    else { last.h = Math.max(last.h, b.high); last.l = Math.min(last.l, b.low); last.c = b.close; }
  }
  const atr: number[] = []; let a = 0;
  W.forEach((w, j) => { const tr = j ? Math.max(w.h - w.l, Math.abs(w.h - W[j - 1].c), Math.abs(w.l - W[j - 1].c)) : w.h - w.l; a = j ? a + (tr - a) / 14 : tr; atr.push(a); });
  const out: Zone[] = [];
  for (let j = k; j < W.length - k - 1; j++) {
    const nb = (d: number) => W[j + d]; const after = W.slice(j + 1, j + 5);
    if ([...Array(2 * k + 1).keys()].every((x) => x === k || W[j].h > nb(x - k).h) && W[j].h - Math.min(...after.map((w) => w.l)) >= away * atr[j])
      out.push({ kind: -1, top: W[j].h, bot: W[j].h - depth * atr[j], from: W[j].t, ready: W[j + k].t + 7 * 86400, touched: null });
    if ([...Array(2 * k + 1).keys()].every((x) => x === k || W[j].l < nb(x - k).l) && Math.max(...after.map((w) => w.h)) - W[j].l >= away * atr[j])
      out.push({ kind: 1, top: W[j].l + depth * atr[j], bot: W[j].l, from: W[j].t, ready: W[j + k].t + 7 * 86400, touched: null });
  }
  // first time price came back into each zone after it was ready
  for (const z of out) for (const b of daily) if (b.time >= z.ready && (z.kind < 0 ? b.high >= z.bot : b.low <= z.top)) { z.touched = b.time; break; }
  return out;
}
