// RSI (Wilder) and MACD on close prices. Returns arrays aligned with the input (null until warmed up).
export function rsi(closes: number[], n = 14): (number | null)[] {
  const out: (number | null)[] = closes.map(() => null);
  if (closes.length <= n) return out;
  let gain = 0, loss = 0;
  for (let i = 1; i <= n; i++) { const d = closes[i] - closes[i - 1]; if (d >= 0) gain += d; else loss -= d; }
  gain /= n; loss /= n;
  out[n] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  for (let i = n + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    gain = (gain * (n - 1) + Math.max(d, 0)) / n;
    loss = (loss * (n - 1) + Math.max(-d, 0)) / n;
    out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  }
  return out;
}

function ema(vals: (number | null)[], n: number): (number | null)[] {
  const k = 2 / (n + 1);
  const out: (number | null)[] = vals.map(() => null);
  let prev: number | null = null, seen = 0, sum = 0;
  for (let i = 0; i < vals.length; i++) {
    const v = vals[i];
    if (v === null) continue;
    if (prev === null) { sum += v; seen++; if (seen === n) { prev = sum / n; out[i] = prev; } continue; }
    prev = v * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

export function macd(closes: number[], fast = 12, slow = 26, sig = 9) {
  const f = ema(closes, fast), s = ema(closes, slow);
  const line = closes.map((_, i) => (f[i] !== null && s[i] !== null ? (f[i] as number) - (s[i] as number) : null));
  const signal = ema(line, sig);
  const hist = line.map((v, i) => (v !== null && signal[i] !== null ? v - (signal[i] as number) : null));
  return { line, signal, hist };
}

export function emaLine(closes: number[], n: number): (number | null)[] {
  const k = 2 / (n + 1), out: (number | null)[] = closes.map(() => null);
  let prev: number | null = null, sum = 0;
  for (let i = 0; i < closes.length; i++) {
    if (prev === null) { sum += closes[i]; if (i === n - 1) { prev = sum / n; out[i] = prev; } continue; }
    prev = closes[i] * k + prev * (1 - k); out[i] = prev;
  }
  return out;
}

export function bollinger(closes: number[], n = 20, m = 2) {
  const up: (number | null)[] = [], mid: (number | null)[] = [], dn: (number | null)[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (i < n - 1) { up.push(null); mid.push(null); dn.push(null); continue; }
    const w = closes.slice(i - n + 1, i + 1), mu = w.reduce((a, b) => a + b, 0) / n;
    const sd = Math.sqrt(w.reduce((a, b) => a + (b - mu) ** 2, 0) / n);
    mid.push(mu); up.push(mu + m * sd); dn.push(mu - m * sd);
  }
  return { up, mid, dn };
}

/** Session VWAP, reset every UTC day (intraday charts). */
export function vwap(bars: { time: number; high: number; low: number; close: number; volume: number }[]): (number | null)[] {
  let day = -1, pv = 0, v = 0;
  return bars.map((b) => {
    const d = Math.floor(b.time / 86400);
    if (d !== day) { day = d; pv = 0; v = 0; }
    const tp = (b.high + b.low + b.close) / 3; pv += tp * b.volume; v += b.volume;
    return v > 0 ? pv / v : null;
  });
}

/** Heikin-Ashi candles. */
export function heikinAshi<T extends { time: number; open: number; high: number; low: number; close: number }>(bars: T[]): T[] {
  const out: T[] = [];
  bars.forEach((b, i) => {
    const c = (b.open + b.high + b.low + b.close) / 4;
    const o = i ? (out[i - 1].open + out[i - 1].close) / 2 : (b.open + b.close) / 2;
    out.push({ ...b, open: o, close: c, high: Math.max(b.high, o, c), low: Math.min(b.low, o, c) });
  });
  return out;
}
