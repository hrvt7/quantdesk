// Micro-trading lab, every minute (pg_cron): manages and opens scalps for 6 strategies on BTC/ETH 1m and 5m,
// on a separate virtual 100k account. Fees are booked per trade. Also runs the price-alert check.
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { loadBars, type Bar, type TF } from "@/lib/market";
import { SCALPS, earlyExit, prepare, signal, type ScalpKey } from "@/lib/scalp";
import { checkAlerts, telegram } from "@/lib/alerts";
import { MACRO, blackout, fmtHu } from "@/lib/macro";
import { maxQty, tradeCost } from "@/lib/costs";

export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const maxDuration = 30;

const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
const RISK = 0.0025;
const RISK_E = 0.005;  // the 500 € account: 0.5 % per trade, same signals as the lab   // 0.25 % of the lab account per scalp
const SYMS = [{ key: "BTC", bin: "BTCUSDT", d: 1 }, { key: "ETH", bin: "ETHUSDT", d: 2 }, { key: "GOLD", bin: "PAXGUSDT", d: 2 }];
const SEC: Record<string, number> = { "1m": 60, "5m": 300, "15m": 900, "1h": 3600, "4h": 14400, "1d": 86400 };
const TFS = ["1m", "5m", "15m", "1h", "4h", "1d"] as const;
const OPEN_TF = new Set<string>(["15m", "1h", "4h", "1d"]);   // 1m and 5m stopped Dec 20 (fees > moves); their trades are archived
const MAX_LEV = 3;                         // notional at most 3× the lab balance

// gold trades only while the real (spot/futures) gold market is open: PAXG trades 24/7 but barely moves at weekends
function goldClosed(now = new Date()) {
  const d = now.getUTCDay(), h = now.getUTCHours();
  return d === 6 || (d === 0 && h < 22) || (d === 5 && h >= 22);
}

type Open = { id: string; account: string; targets?: number[] | null; init_stop?: number | null; tp_hit?: number; strategy: ScalpKey; symbol: string; timeframe: string; side: string; qty: number; entry: number; stop: number; target: number; max_bars: number; entry_bar: number };

export async function GET(req: Request) {
  const token = process.env.SCAN_TOKEN || "";
  if (!token || req.headers.get("x-scan-token") !== token) return new Response("unauthorized", { status: 401 });
  const t0 = Date.now();
  const alerts = await checkAlerts().catch((e) => ({ error: String(e) }));
  // macro heads-up on Telegram, once, 60 minutes before each event (this route runs every minute)
  for (const e of MACRO) {
    const left = Date.parse(e.at) - Date.now();
    if (left <= 60 * 60e3 && left > 59 * 60e3)
      await telegram(`📅 <b>1 óra múlva: ${e.name}</b> (${fmtHu(e.at)})\nHatás: ${e.impact}. A 500 €-s számlák és a demó-rendszerek −2 órától +1 óráig nem nyitnak új kötést; a labor fut tovább, hogy mérjük a hatását.`).catch(() => false);
  }
  const [{ data: acc }, { data: accE }, { data: accX }, { data: open }] = await Promise.all([
    sb.from("paper_account").select("balance").eq("id", "scalp").single(),
    sb.from("paper_account").select("balance").eq("id", "eur500").single(),
    sb.from("paper_account").select("balance").eq("id", "eur500x").single(),
    sb.from("scalp_trades").select("*").eq("status", "nyitott"),
  ]);
  const bal = Number(acc?.balance ?? 100000), balE = Number(accE?.balance ?? 533.25), balX = Number(accX?.balance ?? 533.25);
  const opens: Record<string, unknown>[] = [], closes: Record<string, unknown>[] = [], progress: Record<string, unknown>[] = [];
  const nowS = Math.floor(Date.now() / 1000);

  for (const tf of TFS) for (const s of SYMS) {
    const sec = SEC[tf];
    if (nowS - Math.floor(nowS / sec) * sec >= 90) continue;          // work on a timeframe only right after its bar closed
    if (Date.now() - t0 > 24000) break;
    if (!OPEN_TF.has(tf) && !((open ?? []) as Open[]).some((o) => o.symbol === s.key && o.timeframe === tf)) continue;
    const raw: Bar[] = await loadBars(s.bin, tf as unknown as TF, 300).catch(() => []);
    const bars = raw.filter((b) => b.time + sec <= nowS);           // closed bars only
    if (bars.length < 220) continue;
    const p = prepare(bars);
    const idx = new Map(bars.map((b, i) => [b.time, i]));
    const mine = ((open ?? []) as Open[]).filter((o) => o.symbol === s.key && o.timeframe === tf);
    // manage
    for (const o of mine) {
      const side = o.side === "buy" ? 1 : -1;
      const start = (idx.get(Number(o.entry_bar)) ?? -1) + 1;
      if (start <= 0) continue;
      if (o.targets && o.targets.length) {
        // scaled exits, replayed from entry every run (deterministic): equal parts at each target, stop to entry after the first
        const T = o.targets.map(Number), parts = T.length, qty = Number(o.qty), entry = Number(o.entry), init = Number(o.init_stop ?? o.stop);
        const risk = Math.abs(entry - init);
        let stop = init, hit = 0, rem = 1, real = 0, exit: number | null = null, why = "", exitT = nowS;
        for (let j = start; j < bars.length && exit === null; j++) {
          const x = bars[j]; exitT = x.time + sec;
          if (side > 0 ? x.low <= stop : x.high >= stop) { exit = stop; why = hit ? `stop belépőn (${hit}/${parts} cél után)` : "stop"; break; }
          while (hit < parts && (side > 0 ? x.high >= T[hit] : x.low <= T[hit])) {
            const q = qty / parts; real += side * (T[hit] - entry) * q; rem -= 1 / parts; hit++;
            if (hit === 1) stop = entry;
          }
          if (hit >= parts) { exit = T[parts - 1]; why = "mind a 3 cél"; rem = 0; break; }
          if (j - start + 1 >= o.max_bars) { exit = x.close; why = `időkorlát (${hit}/${parts} cél)`; break; }
        }
        if (exit === null) {
          if (hit !== Number(o.tp_hit ?? 0)) progress.push({ id: o.id, stop: +stop.toFixed(s.d), tp_hit: hit, remaining: +rem.toFixed(4), realized: +(real - tradeCost(s.key, entry, qty * (1 - rem), Number(o.entry_bar), nowS).total).toFixed(2) });
          continue;
        }
        const qr = qty * Math.max(rem, 0);
        const gross = real + side * (exit - entry) * qr, fee = tradeCost(s.key, entry, qty, Number(o.entry_bar), exitT).total, pnl = gross - fee;
        closes.push({ id: o.id, exit: +exit.toFixed(s.d), gross: +gross.toFixed(2), fee: +fee.toFixed(2), pnl: +pnl.toFixed(2), r: +(pnl / (risk * qty)).toFixed(3), exit_reason: why, tp_hit: hit });
        continue;
      }
      let exit: number | null = null, why = "", exitT = nowS;
      for (let j = start; j < bars.length; j++) {
        const x = bars[j]; exitT = x.time + sec;
        if (side > 0 ? x.low <= o.stop : x.high >= o.stop) { exit = Number(o.stop); why = "stop"; break; }
        if (side > 0 ? x.high >= o.target : x.low <= o.target) { exit = Number(o.target); why = "cél"; break; }
        if (earlyExit(o.strategy, p, j, side as 1 | -1)) { exit = x.close; why = "szabály-kilépés"; break; }
        if (j - start + 1 >= o.max_bars) { exit = x.close; why = "időkorlát"; break; }
      }
      if (exit === null) continue;
      const qty = Number(o.qty), entry = Number(o.entry), risk = Math.abs(entry - Number(o.stop));
      const gross = side * (exit - entry) * qty, fee = tradeCost(s.key, entry, qty, Number(o.entry_bar), exitT).total, pnl = gross - fee;
      closes.push({ id: o.id, exit: +exit.toFixed(s.d), gross: +gross.toFixed(2), fee: +fee.toFixed(2), pnl: +pnl.toFixed(2), r: +(pnl / (risk * qty)).toFixed(3), exit_reason: why });
    }
    // open: signal on the last closed bar, one position per strategy/market/timeframe
    const i = bars.length - 1;
    if (!OPEN_TF.has(tf) || nowS - (bars[i].time + sec) > 90) continue;
    if (s.key === "GOLD" && goldClosed()) continue;              // no new gold trades while the real gold market is closed   // no new 1m trades; don't trade old bars
    for (const st of SCALPS) {
      if (mine.some((o) => o.account === "lab" && o.strategy === st.key && !closes.some((c) => c.id === o.id))) continue;
      const sig = signal(st.key, p, i); if (!sig) continue;
      const entry = bars[i].close, risk = Math.abs(entry - sig.stop);
      if (!(risk > 0.0003 * entry)) continue;   // stop inside the spread/noise (e.g. quiet weekend PAXG): not a tradable setup
      const qty = Math.min((bal * RISK) / risk, (bal * MAX_LEV) / entry, maxQty(s.key, bal, entry));
      opens.push({ id: `${st.key}-${s.key}-${tf}-${bars[i].time}`, strategy: st.key, symbol: s.key, timeframe: tf, side: sig.side > 0 ? "buy" : "sell",
        qty: +qty.toFixed(6), entry, stop: +sig.stop.toFixed(s.d), target: +sig.target.toFixed(s.d), max_bars: sig.maxBars, entry_bar: bars[i].time, account: "lab" });
      if (blackout(s.key)) continue;   // the "as if live" accounts sit out high-impact macro events (the lab above keeps measuring)
      // mirror on the 500 € account (sized from its own balance)
      const qE = Math.min((balE * RISK_E) / risk, maxQty(s.key, balE, entry));
      opens.push({ id: `E5-${st.key}-${s.key}-${tf}-${bars[i].time}`, strategy: st.key, symbol: s.key, timeframe: tf, side: sig.side > 0 ? "buy" : "sell",
        qty: +qE.toFixed(8), entry, stop: +sig.stop.toFixed(s.d), target: +sig.target.toFixed(s.d), max_bars: sig.maxBars, entry_bar: bars[i].time, account: "eur500" });
      // aggressive 500 € account: 15m, 1h, 4h and daily strategies, 2 % risk per trade, up to 10× leverage, scaled exits
      if (["15m", "1h", "4h", "1d"].includes(tf) && balX > 20) {
        const qX = Math.min((balX * 0.02) / risk, maxQty(s.key, balX, entry));
        // three targets (1R, 2R, 3R, with the strategy's own target taking the slot it falls in), a third closes at each
        const sd = sig.side, oR = Math.abs(sig.target - entry) / risk;
        const Rs = oR <= 1 ? [oR, 2, 3] : oR <= 2 ? [1, oR, 3] : [1, 2, oR];
        const T = Rs.map((k) => +(entry + sd * k * risk).toFixed(s.d));
        opens.push({ id: `E5X-${st.key}-${s.key}-${tf}-${bars[i].time}`, strategy: st.key, symbol: s.key, timeframe: tf, side: sd > 0 ? "buy" : "sell",
          qty: +qX.toFixed(8), entry, stop: +sig.stop.toFixed(s.d), target: T[2], targets: T, max_bars: Math.max(sig.maxBars, 60), entry_bar: bars[i].time, account: "eur500x" });
      }
    }
  }
  const { error } = await sb.rpc("scalp_write", { token, payload: { opens, closes, progress } });
  return Response.json({ opens: opens.length, closes: closes.length, alerts, error: error?.message ?? null, ms: Date.now() - t0 });
}
