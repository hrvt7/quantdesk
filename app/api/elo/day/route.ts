// Gold's sessions, the dollar and US rates for the strip under the chart. Shared for a minute; every source may fail on its own.
import { dayStart, sessions, tenYear, type DayView } from "@/lib/elo/day";
import { barOpen } from "@/lib/hours";
import { loadBars } from "@/lib/market";
import { stockBars } from "@/lib/stocks";

export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";
let kept: { at: number; v: DayView["rate"] } | null = null;
/** Official par yield curve of the US Treasury, once a day; asked again every hour. */
async function rate(): Promise<DayView["rate"]> {
  if (kept && Date.now() - kept.at < 3600e3) return kept.v;
  const month = async (back: number) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - back); const r = await fetch(`https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml?data=daily_treasury_yield_curve&field_tdr_date_value_month=${d.toISOString().slice(0, 7).replace("-", "")}`, { cache: "no-store", signal: AbortSignal.timeout(9000) }); return r.ok ? r.text() : ""; };
  const a = await month(0), v = tenYear(a) ?? tenYear(a + (await month(1))); if (v) kept = { at: Date.now(), v }; return v ?? kept?.v ?? null;
}
export async function GET() {
  const now = Date.now() / 1000, no = () => null;
  const [g, e, y, ief] = await Promise.all([loadBars("OKX:XAU-USDT-SWAP", "15m", 300).catch(no), loadBars("EURUSDT", "15m", 120).catch(no), rate().catch(no), stockBars("IEF", "15m", 60).catch(no)]);
  if (!g?.length) return Response.json({ error: "unavailable" }, { status: 503 });
  const d0 = dayStart(now), eb = e?.filter((b) => b.time >= d0) ?? [], ref = e?.filter((b) => b.time < d0).pop()?.close;
  const day = (t: number) => new Date(t * 1000).toLocaleDateString("en-CA", { timeZone: "America/New_York" }), reg = ief?.filter((b) => barOpen("QQQ", b.time, 900)) ?? [], L = reg[reg.length - 1], prev = L && reg.filter((b) => day(b.time) < day(L.time)).pop();
  const body: DayView = { sessions: sessions(g.filter((b) => barOpen("GOLD", b.time, 900)), now), dollar: ref && eb.length ? +((ref / eb[eb.length - 1].close - 1) * 100).toFixed(2) : null, rate: y, bonds: L && prev && now - L.time < 2700 ? +((L.close / prev.close - 1) * 100).toFixed(2) : null };
  return Response.json(body, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } });
}
