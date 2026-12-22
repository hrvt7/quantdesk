// Alpaca paper trading (the account behind ALPACA_API_KEY_ID is a paper account): the lab's share trades are sent there as
// bracket orders, so real broker fills can be compared with the lab's own simulation. Paper only, no real money.
const BASE = "https://paper-api.alpaca.markets/v2";
const H = () => ({ "APCA-API-KEY-ID": process.env.ALPACA_API_KEY_ID ?? "", "APCA-API-SECRET-KEY": process.env.ALPACA_API_SECRET_KEY ?? "", "content-type": "application/json" });

export async function paperBracket(id: string, symbol: string, side: "buy" | "sell", qty: number, stop: number, target: number) {
  const r = await fetch(`${BASE}/orders`, { method: "POST", headers: H(), cache: "no-store", body: JSON.stringify({
    symbol, qty: String(qty), side, type: "market", time_in_force: "gtc", order_class: "bracket", client_order_id: id,
    take_profit: { limit_price: target.toFixed(2) }, stop_loss: { stop_price: stop.toFixed(2) } }) });
  return { ok: r.ok, status: r.status, body: await r.text() };
}

type Ord = { id: string; status: string; filled_avg_price: string | null; legs?: Ord[] | null };
export async function paperOrder(id: string): Promise<Ord | null> {
  const r = await fetch(`${BASE}/orders:by_client_order_id?client_order_id=${encodeURIComponent(id)}&nested=true`, { headers: H(), cache: "no-store" });
  return r.ok ? ((await r.json()) as Ord) : null;
}

/** Close the paper position of a lab trade our own manager has closed (time limit, rule exit): cancel its legs, then flatten. */
export async function paperClose(id: string, symbol: string) {
  const o = await paperOrder(id);
  for (const l of o?.legs ?? []) if (!["filled", "canceled", "expired"].includes(l.status)) await fetch(`${BASE}/orders/${l.id}`, { method: "DELETE", headers: H() }).catch(() => null);
  await fetch(`${BASE}/positions/${symbol}`, { method: "DELETE", headers: H() }).catch(() => null);
}

/** Crypto (BTC/ETH): Alpaca has no bracket orders and no shorting for crypto, so a plain market buy; our manager closes it. */
export async function paperCryptoBuy(id: string, coin: string, qty: number) {
  const r = await fetch(`${BASE}/orders`, { method: "POST", headers: H(), cache: "no-store", body: JSON.stringify({
    symbol: `${coin}/USD`, qty: qty.toFixed(4), side: "buy", type: "market", time_in_force: "gtc", client_order_id: id }) });
  return { ok: r.ok, status: r.status, body: await r.text() };
}
