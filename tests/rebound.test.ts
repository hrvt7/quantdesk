import assert from "node:assert/strict";
import test from "node:test";
import { fall, fill, runRebound, REB, REB_COINS } from "../lib/rebound";
import type { Bar } from "../lib/market";
const H = 1_800_000_000 - (1_800_000_000 % 3600), bar = (t: number, c: number) => ({ time: t, open: c, high: c, low: c, close: c, volume: 1, buy: 0 }) as Bar;
test("rebound: fall over 24 closed hours, a missing bar gives nothing", () => {
  const b = Array.from({ length: 27 }, (_, i) => bar(H - (26 - i) * 3600, i === 25 ? 85 : i === 26 ? 50 : 100));   // the last bar is still forming
  assert.ok(Math.abs(fall(b, H)! + 0.15) < 1e-12); assert.equal(fall(b.slice(5), H), null);
});
test("rebound: order book fills", () => {
  const f = fill([[10, 5], [11, 100]], { usd: 105 })!; assert.ok(Math.abs(f.qty - 10) < 1e-9 && Math.abs(f.price - 10.5) < 1e-9);
  const s = fill([[9, 4], [8, 100]], { qty: 8 })!; assert.ok(Math.abs(s.price - 8.5) < 1e-9); assert.equal(fill([[10, 1]], { usd: 100 }), null);
});
test("rebound: opens once, waits 14 days, sells after 24 hours, no link in the messages", async () => {
  const real = globalThis.fetch, db: Record<string, unknown>[] = [], said: string[] = []; let now = H + 60, drop = 0.8;
  globalThis.fetch = (async (u: string) => ({ ok: true, json: async () => (String(u).includes("depth") ? { bids: [["99", "50"]], asks: [["100", "50"]] } : Array.from({ length: 27 }, (_, i) => { const t = Math.floor(now / 3600) * 3600 - (26 - i) * 3600, c = i === 25 && String(u).includes("ETHUSDT") ? 100 * drop : 100; return [t * 1000, c, c, c, c, 1, 0, 0, 0, 0].map(String); })) })) as unknown as typeof fetch;
  const sb = { from: () => ({ select: () => ({ order: () => ({ limit: async () => ({ data: [...db].reverse(), error: null }) }) }) }), rpc: async (f: string, { r }: { r: Record<string, unknown> }) => {
    if (f === "rebound_open") { if (db.some((x) => x.id === r.id)) return { data: false }; db.push({ ...r, status: "nyitott" }); return { data: true }; }
    const o = db.find((x) => x.id === r.id)!; if ("exit" in r) { o.status = "lezárt"; o.exit = r.exit; } else o.mark = r.mark; return { data: true }; } } as never;
  const run = () => runRebound(sb, "t", async (t) => said.push(t), now);
  try {
    assert.equal((await run()).opened, 1); now += 60; assert.equal((await run()).opened, 0); now = H + 3600 + 60; assert.equal((await run()).opened, 0);
    now = H + REB.hold - 60; await run(); assert.equal(db[0].status, "nyitott"); now = H + REB.hold; const e = await run(); assert.equal(e.closed, 1); assert.equal(e.open, 0); assert.equal(db.length, 1);
    now = H + REB.wait + 60; assert.equal((await run()).opened, 1); now = H + 40 * 86400 + 400; drop = 0.8; assert.equal((await run()).opened, 0, "only in the first five minutes");
    assert.match(said[0], /Ethereum VÉTEL/); assert.match(said[1], /eladva: −1,20 \$/); for (const m of said) assert.doesNotMatch(m, /http|\.app/);
  } finally { globalThis.fetch = real; }
});
test("rebound: ten coins", () => assert.equal(new Set(REB_COINS.map((c) => c[0])).size, 10));
