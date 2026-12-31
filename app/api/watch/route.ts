// Hourly watcher (pg_cron): free market checks with a Telegram message. No AI, no orders, no trades.
// ?dry=1 computes everything and returns it without sending or storing anything.
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { loadBars, spotNow, type Bar, type TF } from "@/lib/market";
import { stockBars } from "@/lib/stocks";
import { telegram } from "@/lib/alerts";
import { offHours } from "@/lib/macro";
import { fundingHistory, okxPositioning } from "@/lib/deriv";
import { closesBy, extreme, levelsOf, marketHits, monthOf, weekOf, type Hit, type Market } from "@/lib/watch";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const preferredRegion = "fra1";
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
const LABEL: Record<string, string> = { BTC: "Bitcoin", ETH: "Ethereum", GOLD: "Arany", QQQ: "Nasdaq-100 (QQQ)" };

async function crypto(key: "BTC" | "ETH"): Promise<Market> {
  const s = `${key}USDT`;
  const [daily, w, m, hours] = await Promise.all([loadBars(s, "1d", 760), loadBars(s, "1w", 200), loadBars(s, "1M", 100), loadBars(s, "1h", 30)]);
  // in dollars, as a broker quotes it: the USDT price stood 0.03 to 0.15 % above the dollar index (Dec 31 audit); everything is scaled by the ratio of this minute
  const sp = await spotNow(key).catch(() => null), last = hours[hours.length - 1]?.close, k = sp && last && Math.abs(sp / last - 1) < 0.012 ? sp / last : 1, sc = (b: Bar): Bar => ({ ...b, open: b.open * k, high: b.high * k, low: b.low * k, close: b.close * k });
  return { key, label: LABEL[key], digits: 2, daily: daily.map(sc), weekly: w.map((b) => b.close * k), monthly: m.map((b) => b.close * k), hours: hours.map(sc) };
}

// The OKX gold contract is too young for long averages: those come from PAXG (a gold-backed token), scaled to today's OKX price.
async function gold(): Promise<Market> {
  const o = "OKX:XAU-USDT-SWAP", ix = "OKXI:XAU-USD", both = (tf: TF, n: number) => loadBars(ix, tf, n).then((b) => (b.length >= n ? b : loadBars(o, tf, n))).catch(() => loadBars(o, tf, n));   // spot, as the broker quotes it; the contract when the index does not answer
  const [daily, hours, pw] = await Promise.all([both("1Dutc" as TF, 220), both("1h", 30), loadBars("PAXGUSDT", "1w", 200)]);
  const k = daily[daily.length - 1].close / pw[pw.length - 1].close;
  return { key: "GOLD", label: LABEL.GOLD, digits: 2, daily, hours, weekly: pw.map((b) => b.close * k), monthly: [] };   // no last-year levels: PAXG had a 2025 spike far above spot
}

async function qqq(): Promise<Market> {
  const rows: Bar[] = [];
  for (let off = 0; off < 5000; off += 1000) {
    const { data, error } = await sb.from("stock_daily").select("t,o,h,l,c").eq("symbol", "QQQ").order("t", { ascending: true }).range(off, off + 999);
    if (error) throw new Error(error.message);
    rows.push(...((data ?? []) as Record<string, number>[]).map((r) => ({ time: Number(r.t), open: +r.o, high: +r.h, low: +r.l, close: +r.c, volume: 0 })));
    if ((data ?? []).length < 1000) break;
  }
  const hours = await stockBars("QQQ", "1h", 40);
  const ny = (t: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(t * 1000));
  const lastDay = ny(hours[hours.length - 1].time);
  const today = lastDay > ny(rows[rows.length - 1].time) ? hours.filter((b) => ny(b.time) === lastDay) : [];
  if (today.length) rows.push({ time: today[0].time, open: today[0].open, high: Math.max(...today.map((b) => b.high)), low: Math.min(...today.map((b) => b.low)), close: today[today.length - 1].close, volume: 0 });
  return { key: "QQQ", label: LABEL.QQQ, digits: 2, daily: rows, hours, weekly: closesBy(rows, weekOf), monthly: closesBy(rows, monthOf) };
}

const pct = (x: number, d: number) => (x * 100).toLocaleString("hu-HU", { maximumFractionDigits: d, signDisplay: "always" });

async function positioning(key: "BTC" | "ETH", since: number) {
  const [f, p] = await Promise.all([fundingHistory(key), okxPositioning(key)]), hits: Hit[] = [];
  const push = (id: string, text: string) => hits.push({ key: `${key}|${id}`, symbol: key, cool: 24, text });
  const fe = extreme(f.map((x) => x.v), 60);
  if (fe && f[0].t > since) push(`fund-${fe}`, `a finanszírozási ráta 30 napos ${fe === "max" ? "csúcson" : "mélyponton"} (${pct(f[0].v, 4)}%)`);
  const ch = Array.from({ length: Math.max(0, p.oi.length - 24) }, (_, i) => p.oi[i].v / p.oi[i + 24].v - 1), oe = extreme(ch, 480);
  if (oe) push(`oi-${oe}`, `a nyitott pozíciók értéke 24 óra alatt ${pct(ch[0], 1)}%, ekkora ${oe === "max" ? "növekedés" : "csökkenés"} közel egy hónapja nem volt`);
  const re = extreme(p.ratio.map((x) => x.v), 480);
  if (re) push(`ratio-${re}`, `közel egy hónapja nem voltak ilyen ${re === "max" ? "sokan" : "kevesen"} longban (long/short számlaarány ${p.ratio[0].v.toLocaleString("hu-HU", { maximumFractionDigits: 2 })})`);
  return { hits, info: { funding: f[0]?.v, fundingN: f.length, oi24h: ch[0], oiN: ch.length, ratio: p.ratio[0]?.v, ratioN: p.ratio.length } };
}

async function liquidations(since: number) {
  const { data, error } = await sb.rpc("liq_hourly", { days: 14 });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as { symbol: string; h: number; usd: number; longs: number }[], hits: Hit[] = [];
  for (const k of ["BTC", "ETH", "GOLD"]) {
    const r = rows.filter((x) => x.symbol === k).map((x) => ({ h: Number(x.h), usd: Number(x.usd), longs: Number(x.longs) }));
    const old = r.filter((x) => x.h + 3600 <= since), cur = r.filter((x) => x.h + 3600 > since);
    if (!old.length || !cur.length) continue;
    const age = Date.now() / 1000 - Math.min(...old.map((x) => x.h));
    if (age < 72 * 3600) continue;   // three days of our own history first
    const top = cur.reduce((a, b) => (b.usd > a.usd ? b : a));
    if (!(top.usd > Math.max(...old.map((x) => x.usd)))) continue;
    hits.push({ key: `${k}|liq`, symbol: k, cool: 24, text: `${Math.floor(age / 86400)} nap legnagyobb órás likvidációja az OKX-en: ${(top.usd / 1e6).toLocaleString("hu-HU", { maximumFractionDigits: 2 })} millió $, ${Math.round((top.longs / top.usd) * 100)}% long` });
  }
  return hits;
}

export async function GET(req: Request) {
  const token = process.env.SCAN_TOKEN || "";
  if (!token || req.headers.get("x-scan-token") !== token) return new Response("unauthorized", { status: 401 });
  const t0 = Date.now(), dry = new URL(req.url).searchParams.get("dry") === "1";
  if (offHours() && !dry) return Response.json({ skipped: "22:00–8:00" });
  // the first run of the day looks back over the night, the others over the last hour with some overlap
  const h = +new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hour12: false }).format(new Date()) % 24;
  const since = t0 / 1000 - (h === 8 ? 11.5 : 1.25) * 3600;
  const hits: Hit[] = [], errors: string[] = [], info: Record<string, unknown> = {};
  const run = async (n: string, f: () => Promise<void>) => { try { await f(); } catch (e) { errors.push(`${n}: ${String(e).slice(0, 120)}`); } };
  const markets: [string, () => Promise<Market>][] = [["BTC", () => crypto("BTC")], ["ETH", () => crypto("ETH")], ["GOLD", gold], ["QQQ", qqq]];
  await Promise.all([
    ...markets.map(([n, f]) => run(n, async () => {
      const m = await f();
      hits.push(...marketHits(m, since));
      if (dry) info[n] = { price: m.hours[m.hours.length - 1]?.close, days: m.daily.length, weeks: m.weekly.length, months: m.monthly.length, levels: Object.fromEntries(levelsOf(m).map((l) => [l.id, +l.v.toFixed(2)])) };
    })),
    ...(["BTC", "ETH"] as const).map((k) => run(`${k} pozíciók`, async () => { const p = await positioning(k, since); hits.push(...p.hits); if (dry) info[`${k}_pos`] = p.info; })),
    run("likvidáció", async () => { hits.push(...(await liquidations(since))); }),
  ]);
  if (dry) return Response.json({ hits, info, errors, ms: Date.now() - t0 });
  if (!hits.length) return Response.json({ hits: 0, errors, ms: Date.now() - t0 });
  const { data, error } = await sb.rpc("watch_claim", { token, rows: hits });   // stores and returns only what was not sent recently
  if (error) return Response.json({ error: error.message, errors }, { status: 500 });
  const fresh = new Set((data ?? []) as string[]), send = hits.filter((x) => fresh.has(x.key));
  let sent = false;
  if (send.length) {
    const by = new Map<string, Hit[]>();
    send.forEach((x) => by.set(x.symbol, [...(by.get(x.symbol) ?? []), x]));
    const body = [...by].map(([k, l]) => `<b>${LABEL[k] ?? k}</b>\n${l.map((x) => `• ${x.text}`).join("\n")}`).join("\n\n");
    sent = await telegram(`👁 <b>Piacfigyelő</b>\n\n${body}\n\nCsak értesítés, a rendszer ettől nem köt.`).catch(() => false);
    if (!sent) await sb.rpc("watch_release", { token, keys: send.map((x) => x.key) }).then(() => null, () => null);   // try again next hour
  }
  return Response.json({ hits: hits.length, new: send.length, sent, errors, ms: Date.now() - t0 });
}
