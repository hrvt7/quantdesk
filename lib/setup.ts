// Free pre-check for the AI analyst (Dec 22): the model is only called when the code sees something new on the chart.
// Before this it was asked every 15 minutes per market and answered "wait" about nine times out of ten.
import { TF_SEC, type Bar } from "./market";
import { detect } from "./patterns";

// Replay on the analyst's first 379 decisions (Dec 20–22): 148 calls instead of 379; an older break is not asked about again.
const TFS = ["15m", "1h", "4h"] as const;

function atr(b: Bar[], n = 14) {
  let s = 0;
  for (let k = Math.max(1, b.length - n); k < b.length; k++) s += Math.max(b[k].high - b[k].low, Math.abs(b[k].high - b[k - 1].close), Math.abs(b[k].low - b[k - 1].close));
  return s / n;
}

/** Why the analyst should look now (Hungarian, short), or null when nothing happened. All inputs are closed candles, oldest first. */
export function freshSetup(b: { "15m": Bar[]; "1h": Bar[]; "4h": Bar[] }): string | null {
  const last = b["15m"].at(-1); if (!last) return null;
  const now = last.time + TF_SEC["15m"];
  for (const tf of TFS) {
    const bars = b[tf]; if (bars.length < 30) continue;
    const s = detect(bars).sigs.at(-1);
    // a break counts on the candle that made it, and for at most an hour after that candle closed
    if (s && s.time === bars[bars.length - 1].time && now - (s.time + TF_SEC[tf]) < 3600) return `${s.pattern} ${s.side > 0 ? "felfelé" : "lefelé"} (${tf})`;
  }
  // rejection at a confirmed 1h / 4h swing level: the last 15m candle reached it and closed back at least a quarter ATR away
  const a = atr(b["15m"]);
  for (const tf of ["4h", "1h"] as const) {
    for (const w of detect(b[tf]).swings) {
      if (w.time + 4 * TF_SEC[tf] > last.time) continue;   // a swing is only known three candles later
      if (last.low <= w.value && last.close >= w.value + 0.25 * a && last.open > w.value) return `visszapattanás ${w.value} szintről (${tf})`;
      if (last.high >= w.value && last.close <= w.value - 0.25 * a && last.open < w.value) return `elutasítás ${w.value} szintnél (${tf})`;
    }
  }
  return null;
}
