// Crypto derivatives data without keys (OKX, Binance): shared by the lab and the hourly watcher.
/** OKX top-trader long/short account ratio, hourly, newest first, ~30 days (paged 100 at a time). */
export async function topTrader(k: "BTC" | "ETH") {
  const out: number[] = [];
  let end = "";
  for (let n = 0; n < 8; n++) {
    const r = await fetch(`https://www.okx.com/api/v5/rubik/stat/contracts/long-short-account-ratio-contract-top-trader?instId=${k}-USDT-SWAP&period=1H&limit=100${end ? `&end=${end}` : ""}`, { cache: "no-store" });
    const j = (await r.json()) as { data?: [string, string][] };
    if (!j.data?.length) break;
    out.push(...j.data.map((x) => +x[1]));
    end = j.data[j.data.length - 1][0];
  }
  return out;
}
/** OKX open interest (USD) and the share of accounts long/short (retail crowd), 1h, newest first, ~30 days. */
export async function okxPositioning(k: "BTC" | "ETH") {
  const g = async (path: string) => ((await (await fetch(`https://www.okx.com/api/v5/rubik/stat/contracts/${path}`, { cache: "no-store" })).json()) as { data?: string[][] }).data ?? [];
  const [oi, ra] = await Promise.all([g(`open-interest-volume?ccy=${k}&period=1H`), g(`long-short-account-ratio?ccy=${k}&period=1H`)]);
  return { oi: oi.map((x) => ({ t: +x[0] / 1000, v: +x[1] })), ratio: ra.map((x) => ({ t: +x[0] / 1000, v: +x[1] })) };
}
export async function fundingRate(bin: string): Promise<{ rate: number; time: number } | null> {
  try {
    const r = await fetch(`https://fapi.binance.com/fapi/v1/fundingRate?symbol=${bin}&limit=1`, { cache: "no-store" });
    const j = (await r.json()) as { fundingRate: string; fundingTime: number }[];
    if (Array.isArray(j) && j.length) return { rate: +j[0].fundingRate, time: Math.floor(j[0].fundingTime / 1000) };
  } catch { /* fall through to OKX */ }
  const r = await fetch(`https://www.okx.com/api/v5/public/funding-rate-history?instId=${bin.replace("USDT", "-USDT-SWAP")}&limit=1`, { cache: "no-store" });
  const j = (await r.json()) as { data?: { fundingRate: string; fundingTime: string }[] };
  const x = j.data?.[0];
  return x ? { rate: +x.fundingRate, time: Math.floor(+x.fundingTime / 1000) } : null;
}
/** The last ~33 days of funding prints from OKX (every 8 h), newest first. */
export async function fundingHistory(k: "BTC" | "ETH") {
  const r = await fetch(`https://www.okx.com/api/v5/public/funding-rate-history?instId=${k}-USDT-SWAP&limit=100`, { cache: "no-store" });
  if (!r.ok) throw new Error(`OKX funding ${r.status}`);
  const j = (await r.json()) as { data?: { fundingRate: string; fundingTime: string }[] };
  return (j.data ?? []).map((x) => ({ t: Math.floor(+x.fundingTime / 1000), v: +x.fundingRate }));
}
