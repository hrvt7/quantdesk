// Public data of the live page: the one public account and nothing else. Short shared cache, so many viewers cost one query.
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { accountOf } from "@/lib/elo/accounts";
import { type ShowData, type ShowNote, type ShowTrade } from "@/lib/elo/show";
import { withGap } from "@/lib/elo/gaps";
import { goldGap } from "@/lib/elo/spot";
import { aiValue } from "@/lib/elo/brain";
import { weekOf } from "@/lib/elo/week";

export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const dynamic = "force-dynamic";
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

export async function GET(req: Request) {
  const A = accountOf(new URL(req.url).searchParams.get("acc"));
  const [a, t, n, d, gap, w] = await Promise.all([
    sb.from("paper_account").select("start_balance,balance").eq("id", A.id).maybeSingle(),
    sb.from("scalp_trades").select("id,strategy,symbol,timeframe,side,qty,entry,stop,init_stop,target,opened_at,closed_at,exit,pnl,r,exit_reason,upnl,status,mfe_r,mae_r").eq("account", A.id).order("opened_at", { ascending: false }).limit(500),
    sb.from("elo_notes").select("id,ts,kind,symbol,side,title,body,data").neq("kind", "jel").eq("data->>lang", A.lang).order("ts", { ascending: false }).limit(80),
    sb.from("elo_notes").select("id,symbol,body,data").eq("kind", "döntés").eq("data->>lang", A.lang).order("ts", { ascending: false }).limit(300),
    goldGap(),
    sb.from("elo_notes").select("id,data").like("id", "week%").order("ts", { ascending: false }).limit(200),
  ]);
  if (a.error || t.error || !a.data) return Response.json({ error: "Az adatok most nem érhetők el." }, { status: 503 });
  const fx = Number(a.data.start_balance) / A.eur, eur = (x: unknown) => (x == null ? null : +(Number(x) / fx).toFixed(2)), num = (x: unknown) => (x == null ? null : Number(x));
  // what the AI's halves and skips were worth: the same signals, as the lab took them at full size
  const ds = (d.data ?? []).filter((x) => x.data?.lab && !x.data.auto).map((x) => ({ lab: String(x.data.lab), weight: Number(x.data.weight), symbol: String(x.symbol) })), lab = ds.length ? await sb.from("scalp_trades").select("id,r").in("id", ds.map((x) => x.lab)).eq("status", "lezárt") : { data: [] };
  const labR = Object.fromEntries((lab.data ?? []).map((x) => [x.id, Number(x.r)])), rows = n.data ?? [], why = new Map((d.data ?? []).filter((x) => !x.data?.auto).map((x) => [String(x.id).replace(A.note, A.trade), String(x.body)]));
  const notes = rows.map((x) => ({ id: x.id, ts: x.ts, kind: x.kind, symbol: x.symbol, side: x.side, title: x.title, body: x.body, weight: x.data?.weight ?? null, rule: x.data?.rule ?? null, src: x.data?.src ?? [], ...(x.data?.talk && Date.now() - Date.parse(x.ts) < 60 * 60e3 ? { talk: x.data.talk } : {}) })) as ShowNote[];
  const body: ShowData = { started: A.started, start: A.eur, name: A.name, fx, balance: eur(a.data.balance)!, trades: withGap(t.data ?? [], d.data).map((x) => ({ id: x.id, gap: x.gap ?? null, strategy: x.strategy, symbol: x.symbol, timeframe: x.timeframe, side: x.side, qty: Number(x.qty), entry: Number(x.entry), stop: Number(x.init_stop ?? x.stop), target: Number(x.target), opened_at: x.opened_at, closed_at: x.closed_at, exit: num(x.exit), pnl: eur(x.pnl), r: num(x.r), exit_reason: x.exit_reason, upnl: x.closed_at ? null : eur(x.upnl), mfe: num(x.mfe_r), mae: num(x.mae_r), ...(x.closed_at && why.has(x.id) ? { why: why.get(x.id) } : {}) }) as ShowTrade), notes, ai: aiValue(ds, labR), lessons: rows.find((x) => x.kind === "tanulság")?.data?.lessons ?? [], gap, week: weekOf(w.data ?? []) };
  return Response.json(body, { headers: { "Cache-Control": "public, s-maxage=8, stale-while-revalidate=20" } });
}
