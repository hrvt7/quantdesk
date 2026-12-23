// Candlestick patterns (Dec 23, Ádám: "use them all, then we learn which works"). Lab only, at a tenth of the normal risk.
// Backtest of the same rules on 16 markets, 2021–2026, after costs: every pattern lost (−0.08R … −0.43R), so the 500 € and Alpaca accounts never take them.
// Entry at the close, stop behind the pattern's extreme + 0.1 ATR, target 2R, at most 40 bars.
type B = { time: number; open: number; high: number; low: number; close: number };
export const CANDLES = [
  { key: "c_engulf", name: "Elnyelő gyertya", idea: "a gyertya teste elnyeli az előző, ellentétes testet egy 10 gyertyás mozgás végén; 2R (teszt: −0,28R)" },
  { key: "c_hammer", name: "Kalapács / hullócsillag", idea: "hosszú kanóc a mozgás végén, kis test a túloldalon; 2R (teszt: −0,43R)" },
  { key: "c_doji", name: "Doji megerősítéssel", idea: "alig van teste, a következő gyertya a mozgással szemben zár a szélén túl; 2R (teszt: −0,26R)" },
  { key: "c_star", name: "Hajnal- / esthajnalcsillag", idea: "nagy test, kis test, majd fordulás az első test fele fölé vagy alá; 2R (teszt: −0,27R)" },
  { key: "c_harami", name: "Harami", idea: "kis, ellentétes test az előző nagy test belsejében; 2R (teszt: −0,42R)" },
  { key: "c_tweezer", name: "Csipesz alj / tető", idea: "két gyertya majdnem azonos mélypontja vagy csúcsa; 2R (teszt: −0,40R)" },
  { key: "c_piercing", name: "Áttörő vonal / sötét felhő", idea: "a fordító gyertya az előző nagy test felén túl zár; 2R (teszt: −0,27R)" },
  { key: "c_three", name: "Három katona / három varjú", idea: "három erős gyertya egymás után, egyre feljebb vagy lejjebb záróval: vele megy; 2R (teszt: −0,08R)" },
  { key: "c_marubozu", name: "Marubozu", idea: "nagy test szinte kanóc nélkül: vele megy; 2R (teszt: −0,23R)" },
] as const;
export type CandleKey = (typeof CANDLES)[number]["key"];
export const isCandle = (k: string): k is CandleKey => k.startsWith("c_");
/** Share of the normal lab risk used on candle patterns: they trade often and lose in the backtest; the result in R is not affected. */
export const CANDLE_RISK = 0.1;

export function candleSignal(k: CandleKey, b: B[], atr: number[], i: number) {
  const a = atr[i]; if (!(a > 0) || i < 20) return null;
  const x = b[i], p = b[i - 1], q = b[i - 2], R = x.high - x.low, bx = Math.abs(x.close - x.open), bp = Math.abs(p.close - p.open), rp = p.high - p.low;
  for (const s of [1, -1] as const) {
    const o = s * x.open, c = s * x.close, po = s * p.open, pc = s * p.close, qo = s * q.open, qc = s * q.close;
    const hi = s > 0 ? x.high : -x.low, lo = s > 0 ? x.low : -x.high, plo = s > 0 ? p.low : -p.high;
    const prior = (first: number) => s * (b[first - 1].close - b[first - 11].close) <= -a;   // a move of at least 1 ATR against the trade before the pattern
    let n = 0;   // bars in the pattern when it is there
    switch (k) {
      case "c_engulf": if (R >= 0.8 * a && pc < po && c > o && bx >= 0.5 * a && bx > bp && o <= pc + 0.05 * a && c >= po && prior(i - 1)) n = 2; break;
      case "c_hammer": { const w = Math.min(o, c) - lo; if (R >= 0.8 * a && w >= 2 * bx && w >= 0.6 * R && hi - Math.max(o, c) <= 0.15 * R && prior(i)) n = 1; break; }
      case "c_doji": if (rp >= 0.8 * atr[i - 1] && bp <= 0.1 * rp && (s > 0 ? x.close > p.high : x.close < p.low) && prior(i - 1)) n = 2; break;
      case "c_star": if (R >= 0.8 * a && qc < qo && qo - qc >= 0.7 * a && bp <= 0.3 * a && c > o && c > (qo + qc) / 2 && prior(i - 2)) n = 3; break;
      case "c_harami": if (pc < po && bp >= 0.7 * a && c > o && o >= pc && c <= po && bx <= 0.5 * bp && prior(i - 1)) n = 2; break;
      case "c_tweezer": if (pc < po && c > o && Math.abs(lo - plo) <= 0.05 * a && Math.max(R, rp) >= 0.8 * a && prior(i - 1)) n = 2; break;
      case "c_piercing": if (R >= 0.8 * a && pc < po && bp >= 0.7 * a && c > o && o <= pc + 0.05 * a && c > (po + pc) / 2 && c < po && prior(i - 1)) n = 2; break;
      case "c_three": if (c > o && pc > po && qc > qo && c > pc && pc > qc && bx >= 0.5 * a && bp >= 0.5 * a && qc - qo >= 0.5 * a && hi - c <= 0.25 * R) n = 3; break;
      case "c_marubozu": if (c > o && bx >= 0.9 * R && bx >= a) n = 1; break;
    }
    if (!n) continue;
    const part = b.slice(i - n + 1, i + 1), low = Math.min(...part.map((z) => z.low)), high = Math.max(...part.map((z) => z.high));
    const stop = s > 0 ? low - 0.1 * a : high + 0.1 * a;
    return { side: s, stop, target: x.close + 2 * (x.close - stop), maxBars: 40, geo: { boxes: [[part[0].time, x.time, high, low]] as [number, number, number, number][], label: CANDLES.find((z) => z.key === k)!.name } };
  }
  return null;
}
