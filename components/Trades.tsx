"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { fetchAll } from "@/lib/all";
import { useLivePositions } from "@/lib/ticks";
import { NAMES, fpx, liveOf, mkt, n2, sgn, when } from "@/lib/names";

type Row = { id: string; account?: string; strategy?: string; symbol: string; timeframe: string; side: string; qty: number; entry: number; stop: number; init_stop: number | null; target: number | null; targets?: number[] | null;
  remaining?: number | null; realized?: number | null; mark?: number | null; upnl?: number | null; upnl_r?: number | null; exit: number | null; opened_at: string; closed_at: string | null; pnl: number | null; r: number | null; exit_reason: string | null; reason?: string | null };
type Item = { t: Row; v: number; r: number | null; now?: number | null };
export const ACCOUNTS = [["ai2k", "AI 2000 €", 2000], ["eur500x", "Agresszív 500 €", 500], ["alpaca", "Alpaca", 100000], ["eur500", "500 € számla", 500], ["ai", "AI-demó", 100000]] as const;
const START_USD = 533.25;
const useFx = () => { const [fx, set] = useState(1.0673); useEffect(() => { fetch("https://data-api.binance.vision/api/v3/ticker/price?symbol=EURUSDT").then((r) => r.json()).then((j) => j.price && set(+j.price)).catch(() => {}); }, []); return fx; };
const tone = (x: number) => (Math.abs(x) < 0.005 ? "" : x > 0 ? "up" : "dn");

/** The four accounts side by side: value now and gain or loss since the start. Tapping one selects it. */
export function AccountTabs({ value, px, onPick }: { value: string; px: Record<string, number>; onPick: (id: never) => void }) {
  const fx = useFx();
  const [base0, setBase] = useState<Record<string, number>>({}), [op, setOp] = useState<Row[]>([]);   // closed result since the start (USD) and the open trades
  useEffect(() => {
    const load = async () => {
      const [pa, sc, ao, ac, al] = await Promise.all([
        supabase.from("paper_account").select("id,start_balance,balance"),
        fetchAll<Row>((f, t) => supabase.from("scalp_trades").select("*").eq("status", "nyitott").in("account", ["eur500", "eur500x", "ai2k"]).order("id").range(f, t)),
        fetchAll<Row>((f, t) => supabase.from("paper_trades").select("*").eq("status", "nyitott").order("id").range(f, t)),
        fetchAll<{ pnl: number | null }>((f, t) => supabase.from("paper_trades").select("id,pnl").eq("status", "lezárt").order("id").range(f, t)),
        supabase.from("accounts").select("equity").eq("id", "alpaca-paper").maybeSingle()]);
      const o: Record<string, number> = {};
      for (const a of (pa.data ?? []) as { id: string; start_balance: number; balance: number }[]) if (a.id !== "ai") o[a.id] = Number(a.balance) - Number(a.start_balance);
      o.ai = ac.reduce((x, y) => x + Number(y.pnl ?? 0), 0);   // same basis as the page: closed trades plus open ones
      if (al.data) o.alpaca = Number(al.data.equity) - 100000;
      setBase(o); setOp([...sc, ...ao.map((x) => ({ ...x, account: "ai" }))]);
    };
    load(); const iv = setInterval(load, 60000); return () => clearInterval(iv);
  }, []);
  const d = { ...base0 };
  for (const x of op) if (d[x.account!] != null) d[x.account!] += liveOf(x as never, px).pnl;
  return (
    <div className="atabs" role="group" aria-label="Számla">
      {ACCOUNTS.map(([k, l, st]) => {
        const eur = st <= 2000, ch = d[k], base = st === 2000 ? 2143.2 : eur ? START_USD : st, v = ch == null ? null : (base + ch) / (st === 2000 ? 1.0716 : eur ? fx : 1), p = ch == null ? 0 : ch / base;
        return <button key={k} className={value === k ? "on" : ""} aria-pressed={value === k} onClick={() => onPick(k as never)}>
          <span>{l}</span><b>{v == null ? "…" : `${n2(v, eur ? 2 : 0)} ${eur ? "€" : "$"}`}</b><em className={tone(p * 100)}>{ch == null ? "" : `${sgn(p)}${n2(Math.abs(p) * 100, 1)}%`}</em>
        </button>; })}
    </div>
  );
}

const day = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Vienna" });
const dayName = (k: string) => { const t = day(new Date().toISOString()), y = day(new Date(Date.now() - 864e5).toISOString());
  return k === t ? "Ma" : k === y ? "Tegnap" : new Date(`${k}T12:00:00Z`).toLocaleDateString("hu-HU", { month: "long", day: "numeric", weekday: "short" }); };

/** Open and closed trades of one account, with their sums; closed ones by day, filterable to winners or losers. */
export default function Trades({ account, px, onShow }: { account: string; px: Record<string, number>; onShow?: (symbol: string, tf: string) => void }) {
  const ai = account === "ai", eur = account.startsWith("eur") || account === "ai2k", fx = useFx();
  const [open, setOpen] = useState<Row[] | null>(null), [closed, setClosed] = useState<Row[] | null>(null);
  const [tab, setTab] = useState<"nyitott" | "zart">("nyitott"), [f, setF] = useState<"mind" | "plusz" | "minusz">("mind"), [n, setN] = useState(20);
  useEffect(() => {
    const table = ai ? "paper_trades" : "scalp_trades";
    const q = (st: string) => { const x = supabase.from(table).select("*").eq("status", st); return ai ? x : x.eq("account", account); };
    const load = () => Promise.all([fetchAll<Row>((a, b) => q("nyitott").order("id").range(a, b)), fetchAll<Row>((a, b) => q("lezárt").order("closed_at", { ascending: false }).order("id").range(a, b))])
      .then(([o, c]) => { setOpen(o); setClosed(c.filter((x) => x.closed_at)); }).catch(() => null);
    load(); const iv = setInterval(load, 45000);
    let tm: ReturnType<typeof setTimeout> | null = null;
    const ch = supabase.channel(`trades-${account}`).on("postgres_changes", { event: "*", schema: "public", table }, () => { if (tm) clearTimeout(tm); tm = setTimeout(load, 1500); }).subscribe();
    return () => { supabase.removeChannel(ch); clearInterval(iv); if (tm) clearTimeout(tm); };
  }, [account, ai]);

  // what the broker holds beyond our own rows was opened by hand: shown live, but kept out of the account's strategy sums
  const lp = useLivePositions(account === "alpaca");
  const hand = open ? (lp ?? []).flatMap((p) => {
    const ours = open.filter((t) => t.symbol === p.symbol || (t.symbol === "GOLD" && p.symbol === "GLD") || (t.symbol === "SILVER" && p.symbol === "SLV"));
    const q = p.qty - (ours.some((t) => t.symbol !== p.symbol) ? p.qty : ours.reduce((a, t) => a + (t.side === "buy" ? 1 : -1) * Number(t.qty), 0));
    if (Math.abs(q) < 1e-6) return [];
    const now = px[p.symbol] || p.price; return [{ s: p.symbol, q, entry: p.entry, now, v: q * (now - p.entry), mixed: ours.length > 0 }];
  }) : [];

  const conv = (usd: number) => (eur ? usd / (account === "ai2k" ? 1.0716 : fx) : usd), cur = eur ? "€" : "$";
  const amt = (x: number) => `${Math.abs(x) < 0.005 ? "" : sgn(x)}${n2(Math.abs(x), Math.abs(x) >= 1000 ? 0 : 2)} ${cur}`;
  // positions of practically zero size (no margin was free) carry no result: counted in a note, not listed
  const real = (t: Row) => t.exit_reason === "kézi zárás" || Number(t.qty) * Math.abs(Number(t.entry) - Number(t.init_stop ?? t.stop)) >= 0.05;
  const O = useMemo(() => (open ?? []).filter(real).map((t) => { const l = liveOf(t as never, px); return { t, v: conv(l.pnl), r: l.r as number | null, now: l.px }; }).sort((a, b) => b.v - a.v), [open, px, fx]); // eslint-disable-line react-hooks/exhaustive-deps
  const C = useMemo(() => (closed ?? []).filter(real).map((t) => ({ t, v: conv(Number(t.pnl ?? 0)), r: t.r == null ? null : Number(t.r) })), [closed, fx]); // eslint-disable-line react-hooks/exhaustive-deps
  const sum = (a: { v: number }[]) => a.reduce((x, y) => x + y.v, 0), plus = (a: Item[]) => a.filter((x) => x.v > 0), minus = (a: Item[]) => a.filter((x) => x.v <= 0);
  const isO = tab === "nyitott", base: Item[] = isO ? O : C, list = f === "plusz" ? plus(base) : f === "minusz" ? minus(base) : base;
  const hidden = isO ? (open ?? []).length - O.length : (closed ?? []).length - C.length;
  const name = (t: Row) => (ai ? (t.reason || "").split(":")[0] || "AI elemző" : NAMES[t.strategy ?? ""] ?? t.strategy ?? "");
  const pick = (k: typeof tab) => { setTab(k); setF("mind"); setN(20); };

  const item = (x: Item) => {
    const t = x.t, goal = t.strategy === "confluence" ? 0 : t.targets?.length ? Number(t.targets[t.targets.length - 1]) : Number(t.target);
    return (
      <li key={t.id}><button onClick={() => onShow?.(t.symbol === "GLD" ? "GOLD" : t.symbol === "SLV" ? "SILVER" : t.symbol, t.timeframe)} aria-label={`${mkt(t.symbol)} megnyitása a grafikonon`}>
        <span className="nm"><em className={`side ${t.side === "buy" ? "b" : "s"}`}>{t.side === "buy" ? "Long" : "Short"}</em><b>{mkt(t.symbol)}</b> {t.timeframe}<small>{name(t)}{!isO && t.exit_reason ? `, ${t.exit_reason}` : ""}</small></span>
        <span className="px">{fpx(t.symbol, Number(t.entry))} → {isO ? (x.now != null ? fpx(t.symbol, x.now) : "—") : t.exit != null ? fpx(t.symbol, Number(t.exit)) : "—"}
          <small>{isO ? `stop ${fpx(t.symbol, Number(t.stop))}, ${goal ? `cél ${fpx(t.symbol, goal)}` : t.strategy === "confluence" ? "követi az árat" : "cél —"}` : when(t.closed_at!)}</small></span>
        <span className={`res ${tone(x.v)}`}><b>{amt(x.v)}</b><small>{x.r == null ? "" : `${sgn(x.r)}${n2(Math.abs(x.r))}R`}</small></span>
      </button></li>);
  };
  const shown = list.slice(0, n), days: [string, Item[]][] = [];
  if (!isO) for (const x of shown) { const k = day(x.t.closed_at!), l = days[days.length - 1]; if (l && l[0] === k) l[1].push(x); else days.push([k, [x]]); }

  return (
    <section className="panel trd" aria-label="Kötések">
      {hand.length > 0 && <div className="trd-h">
        <h3>Kézi kötéseid <small>élő ár, a lenti összegekben nincsenek benne</small></h3>
        <ul className="tr-list">{hand.map((h) => <li key={h.s}><button onClick={() => onShow?.(h.s, "5m")} aria-label={`${mkt(h.s)} megnyitása a grafikonon`}>
          <span className="nm"><em className={`side ${h.q > 0 ? "b" : "s"}`}>{h.q > 0 ? "Long" : "Short"}</em><b>{mkt(h.s)}</b><small>{n2(Math.abs(h.q), Number.isInteger(h.q) ? 0 : 2)} db{h.mixed ? ", közös átlagár a rendszerével" : ""}</small></span>
          <span className="px">{fpx(h.s, h.entry)} → <b>{fpx(h.s, h.now)}</b><small>belépő és mostani ár</small></span>
          <span className={`res ${tone(h.v)}`}><b>{amt(h.v)}</b><small>1 $ mozgás: {n2(Math.abs(h.q), 0)} $</small></span>
        </button></li>)}</ul></div>}
      <div className="trd-tabs" role="group" aria-label="Nyitott vagy lezárt kötések">
        {([["nyitott", "Nyitott", O, open], ["zart", "Lezárt", C, closed]] as const).map(([k, l, a, raw]) => (
          <button key={k} className={tab === k ? "on" : ""} aria-pressed={tab === k} onClick={() => pick(k)}>
            <span>{l} <i>{raw ? `${a.length} db` : ""}</i></span><b className={tone(sum(a))}>{raw ? amt(sum(a)) : "…"}</b>
          </button>))}
      </div>
      <div className="trd-f" role="group" aria-label="Szűrés eredmény szerint">
        <button className={f === "mind" ? "on" : ""} aria-pressed={f === "mind"} onClick={() => setF("mind")}>Mind</button>
        <button className={f === "plusz" ? "on" : ""} aria-pressed={f === "plusz"} onClick={() => setF("plusz")}>Plusz <i>{plus(base).length}</i> <b className={tone(sum(plus(base)))}>{amt(sum(plus(base)))}</b></button>
        <button className={f === "minusz" ? "on" : ""} aria-pressed={f === "minusz"} onClick={() => setF("minusz")}>Mínusz <i>{minus(base).length}</i> <b className={tone(sum(minus(base)))}>{amt(sum(minus(base)))}</b></button>
      </div>
      {(isO ? open : closed) && !list.length && <p className="empty">{f !== "mind" ? "Ilyen kötés most nincs." : isO ? "Most nincs nyitott pozíció ezen a számlán." : "Ezen a számlán még nem zárult kötés."}</p>}
      {isO ? <ul className="tr-list">{shown.map(item)}</ul> : days.map(([k, l]) => { const all = list.filter((x) => day(x.t.closed_at!) === k);
        return <div key={k} className="trd-d"><h3>{dayName(k)}<span>{all.length} kötés <b className={tone(sum(all))}>{amt(sum(all))}</b></span></h3><ul className="tr-list">{l.map(item)}</ul></div>; })}
      {list.length > n && <button className="ov-more" onClick={() => setN(n + 40)}>Még {list.length - n} kötés</button>}
      {hidden > 0 && <p className="trd-n">{hidden} nulla méretű kötés nincs a listában: nyitáskor nem volt rájuk szabad fedezet, eredményük nincs.</p>}
    </section>
  );
}
