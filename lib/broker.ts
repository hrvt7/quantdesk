// Broker contract specifications and position sizing for the accounts that are run "as if live" (IC Markets, MT5).
// IMPORTANT: every row below is marked verified: false. The values are the broker's commonly published ones and have NOT been
// read from the MT5 symbol specification yet. Set BROKER_SPECS_STRICT=1 to refuse sizing on unverified rows; flip `verified`
// only after checking the symbol in MT5 (Market Watch → Specification).
import { quoteUsd, type Rates } from "./fx";
import { SPEC as COST } from "./costs";

export type BrokerSpec = { contract: number; minLot: number; lotStep: number; maxLot: number; quote: string; verified: boolean };
const fx = (quote: string): BrokerSpec => ({ contract: 100_000, minLot: 0.01, lotStep: 0.01, maxLot: 200, quote, verified: false });
const share: BrokerSpec = { contract: 1, minLot: 1, lotStep: 1, maxLot: 10_000, quote: "USD", verified: false };
export const BROKER: Record<string, BrokerSpec> = {
  GOLD: { contract: 100, minLot: 0.01, lotStep: 0.01, maxLot: 100, quote: "USD", verified: false },
  SILVER: { contract: 5000, minLot: 0.01, lotStep: 0.01, maxLot: 100, quote: "USD", verified: false },
  BTC: { contract: 1, minLot: 0.01, lotStep: 0.01, maxLot: 20, quote: "USD", verified: false },
  ETH: { contract: 1, minLot: 0.01, lotStep: 0.01, maxLot: 200, quote: "USD", verified: false },
  EURUSD: fx("USD"), GBPUSD: fx("USD"), AUDUSD: fx("USD"), NZDUSD: fx("USD"),
  USDJPY: fx("JPY"), EURJPY: fx("JPY"), GBPJPY: fx("JPY"), USDCAD: fx("CAD"), AUDCAD: fx("CAD"), NZDCAD: fx("CAD"), USDCHF: fx("CHF"), USDMXN: fx("MXN"),
  NVDA: share, V: share, ANT: share, QQQ: share,
};

export type Reject = "no_spec" | "unverified_spec" | "zero_volume" | "below_min_volume" | "no_fx_rate" | "bad_input" | "insufficient_equity" | "insufficient_margin";
export type Volume = { ok: true; theoretical: number; lots: number; volume: number; capped: boolean } | { ok: false; reason: Reject; theoretical: number };
const strictEnv = () => process.env.BROKER_SPECS_STRICT === "1";

/** Units → broker-valid units. Rounds DOWN to the lot step (never up), refuses below the minimum, caps at the maximum. */
export function normalizeVolume(symbol: string, units: number, specs: Record<string, BrokerSpec> = BROKER, strict = strictEnv()): Volume {
  const s = specs[symbol];
  if (!Number.isFinite(units)) return { ok: false, reason: "bad_input", theoretical: 0 };
  if (!s) return { ok: false, reason: "no_spec", theoretical: units };
  if (strict && !s.verified) return { ok: false, reason: "unverified_spec", theoretical: units };
  if (!(units > 0)) return { ok: false, reason: "zero_volume", theoretical: units };
  const steps = Math.floor(units / s.contract / s.lotStep + 1e-9);
  let lots = +(steps * s.lotStep).toFixed(8);
  if (lots < s.minLot) return { ok: false, reason: "below_min_volume", theoretical: units };
  const capped = lots > s.maxLot; if (capped) lots = s.maxLot;
  return { ok: true, theoretical: units, lots, volume: +(lots * s.contract).toFixed(8), capped };
}

/** One position may tie up at most this share of the account as margin (Dec 22: a 1.9M EUR/USD had left nothing for the next trade). */
export const MARGIN_CAP = 0.3;
/** Refused when the free margin cannot carry at least this share of the planned size: a crumb with a big R only distorts the record. */
export const MIN_FILL = 0.5;

export type SizeIn = { symbol: string; equity: number; riskPct: number; entry: number; stop: number; usedMargin: number; rates?: Rates; nowS?: number; convert?: boolean; specs?: Record<string, BrokerSpec>; strict?: boolean };
export type Sized = { ok: true; volume: number; lots: number; riskUsd: number; conv: number } | { ok: false; reason: Reject };

/** Position size in units for a planned risk, as the broker would accept it (equity and margin in USD). */
export function sizePosition(i: SizeIn): Sized {
  const dist = Math.abs(i.entry - i.stop), spec = (i.specs ?? BROKER)[i.symbol], no = (reason: Reject): Sized => ({ ok: false, reason });
  if (![i.equity, i.riskPct, i.entry, i.stop, i.usedMargin].every(Number.isFinite) || !(i.entry > 0) || !(dist > 0) || !(i.riskPct > 0)) return no("bad_input");
  if (!(i.equity > 0)) return no("insufficient_equity");
  if (!spec) return no("no_spec");
  const conv = i.convert === false ? 1 : quoteUsd(i.symbol, i.entry, i.rates ?? {}, i.nowS ?? Math.floor(Date.now() / 1000), undefined, spec.quote);
  if (conv === null) return no("no_fx_rate");
  const byRisk = (i.equity * i.riskPct) / (dist * conv), perUsd = (COST[i.symbol]?.maxLev ?? 5) / (i.entry * conv), least = spec.minLot * spec.contract;
  if (byRisk < least) return no("below_min_volume");                                       // even the smallest lot would risk more than planned
  const planned = Math.min(byRisk, Math.max(i.equity * MARGIN_CAP * perUsd, least));       // the smallest lot may exceed the cap on a small account
  const free = Math.max(0, i.equity - i.usedMargin) * perUsd;
  if (free < MIN_FILL * planned) return no("insufficient_margin");
  const v = normalizeVolume(i.symbol, Math.min(planned, free), i.specs, i.strict);
  if (!v.ok) return no(v.reason === "below_min_volume" ? "insufficient_margin" : v.reason);
  return { ok: true, volume: v.volume, lots: v.lots, riskUsd: v.volume * dist * conv, conv };
}
