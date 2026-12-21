// Twelve Data (free key, entered via the Telegram bot): forex pairs and spot gold. Free tier: 8 requests/minute, 800/day,
// so the app pulls daily bars once a day into fx_bars and everything else reads that table.
import { apiKey } from "./apikeys";
export const FX = ["EUR/USD", "GBP/USD", "USD/JPY", "AUD/USD", "USD/CAD", "USD/CHF", "NZD/USD", "USD/MXN", "EUR/JPY", "GBP/JPY", "XAU/USD"];
const TD_TF: Record<string, string> = { "15m": "15min", "1h": "1h", "4h": "4h", "1d": "1day", "1w": "1week" };
export type FxBar = { s: string; tf: string; t: number; o: number; h: number; l: number; c: number };

export async function tdSeries(symbol: string, tf: string, size = 5000): Promise<FxBar[]> {
  const key = await apiKey("twelvedata"); if (!key) throw new Error("nincs Twelve Data kulcs");
  const r = await fetch(`https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(symbol)}&interval=${TD_TF[tf]}&outputsize=${size}&timezone=UTC&order=ASC&apikey=${key}`, { cache: "no-store" });
  const j = (await r.json()) as { status?: string; message?: string; values?: { datetime: string; open: string; high: string; low: string; close: string }[] };
  if (j.status !== "ok" || !j.values) throw new Error(`Twelve Data: ${j.message ?? r.status}`);
  return j.values.map((v) => ({ s: symbol, tf, t: Math.floor(Date.parse(v.datetime.length <= 10 ? `${v.datetime}T00:00:00Z` : `${v.datetime.replace(" ", "T")}Z`) / 1000), o: +v.open, h: +v.high, l: +v.low, c: +v.close }));
}
