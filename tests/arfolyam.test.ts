import assert from "node:assert/strict";
import test from "node:test";
import { streamInst, type Bar, type Instrument, type TF } from "../lib/market";
test("live gold price: the pushed quote moves the running candle between two questions", async () => {
  const g = globalThis as unknown as { fetch: unknown; WebSocket: unknown }, was = { f: g.fetch, w: g.WebSocket }, t = Math.floor(Date.now() / 60000) * 60000, socks: { onmessage?: (e: { data: string }) => void; onopen?: () => void; sent: string[]; closed?: boolean }[] = [];
  g.fetch = async () => ({ ok: true, json: async () => ({ data: [[String(t), "100", "101", "99", "100", "5"], [String(t - 60000), "98", "101", "97", "100", "5"]] }) });
  g.WebSocket = class { readyState = 1; sent: string[] = []; onmessage?: (e: { data: string }) => void; onopen?: () => void; closed = false; constructor() { socks.push(this); } send(x: string) { this.sent.push(x); } close() { this.closed = true; } };
  const got: Bar[] = [], off = streamInst({ binance: "OKX:XAU-USDT-SWAP" } as Instrument, "1h" as TF, (b) => got.push(b));
  try {
    socks[0].onopen!(); assert.match(socks[0].sent[0], /tickers/); await new Promise((r) => setTimeout(r, 1200)); assert.equal(got[got.length - 1].close, 100);
    socks[0].onmessage!({ data: "pong" }); socks[0].onmessage!({ data: JSON.stringify({ data: [{ bidPx: "101.9", askPx: "102.1" }] }) });
    const b = got[got.length - 1]; assert.equal(b.close, 102); assert.equal(b.high, 102); assert.equal(b.low, 99);
  } finally { off(); g.fetch = was.f; g.WebSocket = was.w; } assert.ok(socks[0].closed);
});
