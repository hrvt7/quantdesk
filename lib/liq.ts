// Liquidations (forced closes) from OKX USDT perpetuals: public, no key. OKX keeps only about a day of them,
// so the scalp cron stores every one it sees in Supabase (table liquidations) to build our own history.
export const LIQ: { key: string; uly: string; ctVal: number }[] = [
  { key: "BTC", uly: "BTC-USDT", ctVal: 0.01 },
  { key: "ETH", uly: "ETH-USDT", ctVal: 0.1 },
  { key: "GOLD", uly: "XAU-USDT", ctVal: 0.001 },
  { key: "SILVER", uly: "XAG-USDT", ctVal: 0.01 },
];

export type LiqRow = { id: string; symbol: string; ts: number; pos_side: "long" | "short"; px: number; usd: number };

/** Latest liquidations (one page of up to 100, newest first; for BTC that is the last 1–3 hours). */
export async function latestLiq(m: (typeof LIQ)[number], after?: string): Promise<LiqRow[]> {
  const u = `https://www.okx.com/api/v5/public/liquidation-orders?instType=SWAP&uly=${m.uly}&state=filled&limit=100${after ? `&after=${after}` : ""}`;
  const r = await fetch(u, { cache: "no-store", headers: { "user-agent": "Mozilla/5.0" } });
  if (!r.ok) throw new Error(`OKX likvidáció ${r.status}`);
  const j = (await r.json()) as { data?: { details?: { ts: string; bkPx: string; sz: string; posSide: string }[] }[] };
  return (j.data?.[0]?.details ?? []).map((d) => ({
    id: `${m.key}|${d.ts}|${d.bkPx}|${d.sz}|${d.posSide}`, symbol: m.key, ts: +d.ts,
    pos_side: d.posSide === "short" ? "short" : "long", px: +d.bkPx, usd: +(+d.sz * m.ctVal * +d.bkPx).toFixed(2),
  }));
}
