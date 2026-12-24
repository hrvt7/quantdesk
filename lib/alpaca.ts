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

type Ord = { id: string; status: string; filled_avg_price: string | null; legs?: POrder[] | null };
export async function paperOrder(id: string): Promise<Ord | null> {
  const r = await fetch(`${BASE}/orders:by_client_order_id?client_order_id=${encodeURIComponent(id)}&nested=true`, { headers: H(), cache: "no-store" });
  return r.ok ? ((await r.json()) as Ord) : null;
}

/** Close the paper position of a lab trade our own manager has closed (time limit, rule exit): cancel its legs, then flatten. */
export async function paperClose(id: string, symbol: string) {
  const o = await paperOrder(id);
  for (const l of o?.legs ?? []) if (!["filled", "canceled", "expired"].includes(l.status)) await fetch(`${BASE}/orders/${l.id}`, { method: "DELETE", headers: H() }).catch(() => null);
  return flatten(symbol);
}

/** Flatten one paper position. The shares stay reserved until the cancelled stop / target legs are really gone, so a refused close is retried (Dec 22: ANT stayed open because of this). */
async function flatten(symbol: string) {
  let last = "";
  for (let k = 0; k < 6; k++) {
    const r = await fetch(`${BASE}/positions/${symbol}`, { method: "DELETE", headers: H() }).catch(() => null);
    if (r?.ok) return { ok: true, status: r.status, note: "" };
    if (r?.status === 404) return { ok: true, status: 404, note: "nincs pozíció" };
    last = r ? `${r.status} ${(await r.text()).slice(0, 160)}` : "hálózati hiba";
    await new Promise((f) => setTimeout(f, 700));
  }
  return { ok: false, status: 0, note: last };
}

export type POrder = { id: string; client_order_id: string; symbol: string; side: string; type: string; status: string; qty: string; filled_qty: string; filled_avg_price: string | null; stop_price: string | null; limit_price: string | null; submitted_at: string; filled_at: string | null; legs?: POrder[] | null };
/** Paper orders, newest first (read only). */
export async function paperOrders(status: "open" | "all", symbols?: string[]) {
  const r = await fetch(`${BASE}/orders?status=${status}&limit=100&nested=false&direction=desc${symbols?.length ? `&symbols=${symbols.join(",")}` : ""}`, { headers: H(), cache: "no-store" });
  if (!r.ok) throw new Error(`Alpaca ${r.status}`);
  return (await r.json()) as POrder[];
}
/** Cancel everything still open on a symbol, then flatten it. Paper account only (BASE is the paper host). */
export async function paperFlatten(symbol: string) {
  for (const o of await paperOrders("open", [symbol])) await fetch(`${BASE}/orders/${o.id}`, { method: "DELETE", headers: H() }).catch(() => null);
  return flatten(symbol);
}

/** Crypto (BTC/ETH): Alpaca has no bracket orders and no shorting for crypto, so a plain market buy; our manager closes it. */
export async function paperCryptoBuy(id: string, coin: string, qty: number) {
  const r = await fetch(`${BASE}/orders`, { method: "POST", headers: H(), cache: "no-store", body: JSON.stringify({
    symbol: `${coin}/USD`, qty: qty.toFixed(4), side: "buy", type: "market", time_in_force: "gtc", client_order_id: id }) });
  return { ok: r.ok, status: r.status, body: await r.text() };
}

type Exit = Pick<POrder, "side" | "type" | "status" | "filled_qty" | "filled_avg_price" | "filled_at" | "submitted_at" | "client_order_id">;
/** The broker's real exit of one of our trades: its own filled stop / target leg, else the market order our manager sent at closing. */
export function realExit(t: { side: string; qty: number; closed_at: string }, legs: Exit[], all: Exit[]) {
  const out = t.side === "buy" ? "sell" : "buy", done = (o: Exit) => o.side === out && o.status === "filled" && Number(o.filled_qty) === Number(t.qty) && Number(o.filled_avg_price) > 0 && !!o.filled_at;
  const from = Date.parse(t.closed_at) - 120e3;
  const x = legs.find(done) ?? all.filter((o) => done(o) && o.type === "market" && !o.client_order_id.startsWith("ALP-") && Date.parse(o.submitted_at) >= from)
    .sort((a, b) => Date.parse(a.submitted_at) - Date.parse(b.submitted_at))[0];
  return x ? { fill: Number(x.filled_avg_price), at: x.filled_at as string } : null;
}

/** Everything filled on the paper account since a day, oldest first, and the market orders still waiting (read only). */
export async function paperFills(from: string) {
  const all: POrder[] = []; let after = from;
  for (let k = 0; k < 8; k++) {
    const r = await fetch(`${BASE}/orders?status=all&limit=500&nested=false&direction=asc&after=${encodeURIComponent(after)}`, { headers: H(), cache: "no-store" }); if (!r.ok) throw new Error(`Alpaca ${r.status}`);
    const q = (await r.json()) as POrder[]; all.push(...q.filter((o) => !all.some((x) => x.id === o.id))); if (q.length < 500) break; after = q[q.length - 1].submitted_at;
  }
  const sym = (s: string) => s.replace("/", "");
  return { fills: all.filter((o) => Number(o.filled_qty) > 0 && o.filled_avg_price && o.filled_at).map((o) => ({ symbol: sym(o.symbol), side: o.side as "buy" | "sell", qty: Number(o.filled_qty), price: Number(o.filled_avg_price), at: o.filled_at!, ours: o.client_order_id.startsWith("ALP-") ? o.client_order_id : null })),
    waiting: all.filter((o) => o.type === "market" && ["new", "accepted", "pending_new", "held"].includes(o.status)).map((o) => ({ symbol: sym(o.symbol), side: o.side, qty: Number(o.qty) - Number(o.filled_qty) })) };
}
