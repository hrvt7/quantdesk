import test from "node:test"; import assert from "node:assert/strict"; import { existsSync, readFileSync } from "node:fs";
import * as P from "../lib/piacok"; import { marketOpen } from "../lib/hours";
test("broker symbols find their market", () => {
  for (const [a, b] of Object.entries({ BTCUSD: "BTC", "XAUUSD.r": "GOLD", XAUUSDm: "GOLD", "US100.cash": "i:US100", USTEC: "i:US100", NAS100: "i:US100", "US500.cash": "i:US500", "USOIL.cash": "i:CL", XBRUSD: "i:BZ", EURUSD: "EURUSD", "GBPJPY+": "GBPJPY", EURGBPm: "EURGBP", SOLUSD: "c:SOL", XRPUSDT: "c:XRP", NVDA: "s:NVDA", "#AAPL": "s:AAPL", "TSLA.NAS": "s:TSLA" })) assert.equal(P.fromBroker(a), b, a);
  for (const x of ["GER40.cash", "UK100", "VALAMI", ""]) assert.equal(P.fromBroker(x), null, x);
});
test("a key alone gives the feed", () => {
  assert.equal(P.inst("c:SOL")!.binance, "SOLUSDT"); assert.equal(P.inst("i:US100")!.binance, "OKX:US100-USDT-SWAP"); assert.equal(P.inst("EURGBP")!.binance, "FX:EUR/GBP"); assert.equal(P.inst("x:A"), null); assert.equal(P.inst("c:SOL"), P.inst("c:SOL"));
});
test("hours", () => {
  const sun = Date.UTC(2026, 11, 27, 11) / 1000, tue = Date.UTC(2026, 11, 29, 16) / 1000, night = Date.UTC(2026, 11, 29, 4) / 1000;
  assert.deepEqual(["c:SOL", "s:NVDA", "i:US100", "EURGBP", "w:SAMSUNG"].map((k) => marketOpen(k, sun)), [true, false, false, false, true]);
  assert.deepEqual(["s:NVDA", "i:US100"].map((k) => [marketOpen(k, tue), marketOpen(k, night)]), [[true, false], [true, true]]);
});
test("following", () => {
  assert.deepEqual(P.suggest(["BTCUSD"]).map(([k]) => k), P.START); assert.deepEqual(P.suggest(["EURUSD", "US100.cash", "US100.cash", "GBPUSD"]).map(([k]) => k), ["i:US100", "EURUSD", "GBPUSD"]);
  const a = P.withSlots([["GOLD"], ["c:SOL", 2], ["EURGBP"]], {}); assert.deepEqual(a.slots, { "c:SOL": 17, EURGBP: 18 });
  const b = P.withSlots([["i:CL"]], a.slots); assert.equal(b.slots["i:CL"], 19); assert.equal(b.slots["c:SOL"], 17); assert.equal(P.noteOf("GOLD", b.slots), "12"); assert.equal(P.noteOf("i:CL", b.slots), "19");
  assert.equal(P.follow({ list: [] }), null); assert.deepEqual(P.follow({ list: [["GOLD"], ["GOLD"], ["rossz"], 5, ["s:NVDA", 2]] })!.list.map((x) => x[0]), ["GOLD", "s:NVDA"]);
});
test("the whole list", { skip: !existsSync("/tmp/okx.json") || !existsSync("/tmp/bin.json") }, () => {
  const j = (f: string) => JSON.parse(readFileSync(f, "utf8")), l = P.catalogue(j("/tmp/okx.json").data, j("/tmp/bin.json").symbols, new Map());
  assert.equal(new Set(l.map((x) => x.k)).size, l.length); console.log(l.length, P.GROUPS.map(([g]) => [g, l.filter((x) => x.g === g).length]).join(" | "));
  assert.equal(P.search(l, "tesla", null)[0].k, "s:TSLA"); assert.equal(P.search(l, "NAS100", null)[0].k, "i:US100"); assert.equal(P.search(l, "olaj", null)[0].k.slice(0, 2), "i:"); assert.equal(P.search(l, "eur/gbp", null)[0].k, "EURGBP"); assert.equal(P.search(l, "arany", null)[0].k, "GOLD");
});
