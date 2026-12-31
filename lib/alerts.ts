// Server-only: price alerts (create, check, Telegram notify).
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";
import { CHART_INSTRUMENTS, loadBars, SPOT_IX, type TF } from "@/lib/market";

const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
const token = () => process.env.SCAN_TOKEN || "";

type Range = { high: number; low: number; last: number };

async function alpaca(path: string) {
  const key = process.env.ALPACA_API_KEY_ID, secret = process.env.ALPACA_API_SECRET_KEY;
  if (!key || !secret) throw new Error("no market data key");
  const r = await fetch(`https://data.alpaca.markets/v2/stocks/${path}`, { headers: { "APCA-API-KEY-ID": key, "APCA-API-SECRET-KEY": secret }, cache: "no-store" });
  if (!r.ok) throw new Error(`alpaca ${r.status}`);
  return r.json();
}

/** High/low/last of the instrument since `sinceMs` (1-minute bars), so touches between checks are not missed. */
export async function rangeSince(symbol: string, sinceMs: number): Promise<Range> {
  const inst = CHART_INSTRUMENTS.find((i) => i.key === symbol);
  if (!inst) throw new Error("unknown symbol");
  const start = Math.max(sinceMs, Date.now() - 6 * 3600 * 1000);
  if (inst.stock) {
    const j = (await alpaca(`${inst.stock}/bars?timeframe=1Min&feed=iex&start=${new Date(start).toISOString()}&limit=1000`)) as { bars: { h: number; l: number; c: number }[] | null };
    const bars = j.bars ?? [];
    if (!bars.length) {
      const t = (await alpaca(`${inst.stock}/trades/latest?feed=iex`)) as { trade: { p: number } };
      return { high: t.trade.p, low: t.trade.p, last: t.trade.p };
    }
    return { high: Math.max(...bars.map((b) => b.h)), low: Math.min(...bars.map((b) => b.l)), last: bars[bars.length - 1].c };
  }
  const spot = SPOT_IX[inst.key];   // an alert is set at the broker's price, so it is checked against spot where there is one (Dec 31 audit: the gold contract stood 6 to 7 dollars above it)
  if (spot || inst.binance.includes(":")) {   // gold and silver (OKX) and stored forex are not on Binance; before Dec 22 their alerts never fired
    const tf = (inst.binance.startsWith("FX:") ? "1h" : "1m") as TF, all = await (spot ? loadBars(spot, tf, 361).catch(() => loadBars(inst.binance, tf, 361)) : loadBars(inst.binance, tf, 361));
    const b = all.filter((x) => x.time * 1000 >= start - (tf === "1h" ? 3600e3 : 60e3)), use = b.length ? b : all.slice(-1);
    if (!use.length) throw new Error("no data");
    return { high: Math.max(...use.map((x) => x.high)), low: Math.min(...use.map((x) => x.low)), last: use[use.length - 1].close };
  }
  const r = await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${inst.binance}&interval=1m&startTime=${start}&limit=1000`, { cache: "no-store" });
  if (!r.ok) throw new Error(`binance ${r.status}`);
  const rows = (await r.json()) as string[][];
  if (!rows.length) throw new Error("no data");
  return { high: Math.max(...rows.map((k) => +k[2])), low: Math.min(...rows.map((k) => +k[3])), last: +rows[rows.length - 1][4] };
}

/** Keeps a sent message for the journal page; a failure here never matters to the sender. */
const logged = async (kind: "own" | "channel", body: string) => { try { await sb.rpc("tg_log", { token: token(), kind, body }); } catch { /* the message itself is out */ } };

export async function telegram(text: string, silent = false): Promise<boolean> {
  let bot = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!bot || !chat) {
    const { data } = await sb.rpc("get_notify_config", { token: token() });
    const c = (data ?? {}) as { bot?: string; chat?: string };
    bot = c.bot ?? undefined; chat = c.chat ?? undefined;
  }
  if (!bot || !chat) return false;
  const r = await fetch(`https://api.telegram.org/bot${bot}/sendMessage`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: true, ...(silent ? { disable_notification: true } : {}) }),
  });
  if (r.ok) await logged("own", text);
  return r.ok;
}

/** To the public channel, if the owner has connected one, with a picture when there is one. Gives the message number, so that the closing can answer the opening. null = no channel. */
export async function channel(text: string, png?: ArrayBuffer | null, replyTo?: number | null): Promise<number | false | null> {
  const id = async (r: Response) => { if (!r.ok) return false as const; await logged("channel", text); return Number(((await r.json()) as { result?: { message_id?: number } }).result?.message_id ?? 0); }, reply = replyTo ? { message_id: replyTo, allow_sending_without_reply: true } : null;
  const { data } = await sb.rpc("get_notify_config", { token: token() }), c = (data ?? {}) as { bot?: string; channel?: string }, bot = process.env.TELEGRAM_BOT_TOKEN || c.bot;
  if (!bot || !c.channel) return null;
  if (png) {
    const f = new FormData(); f.set("chat_id", c.channel); f.set("caption", text); f.set("parse_mode", "HTML"); f.set("photo", new Blob([png], { type: "image/png" }), "trade.png"); if (reply) f.set("reply_parameters", JSON.stringify(reply));
    const r = await fetch(`https://api.telegram.org/bot${bot}/sendPhoto`, { method: "POST", body: f }).catch(() => null);
    if (r?.ok) return id(r);
    if (!r) return false;   // unknown outcome: not sent a second time right away
  }
  return id(await fetch(`https://api.telegram.org/bot${bot}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: c.channel, text, parse_mode: "HTML", disable_web_page_preview: true, ...(reply ? { reply_parameters: reply } : {}) }) }));
}
/** Corrects the words under a post that is already in the channel; its picture stays. */
export async function editChannel(msg: number, text: string): Promise<boolean> {
  const { data } = await sb.rpc("get_notify_config", { token: token() }), c = (data ?? {}) as { bot?: string; channel?: string }, bot = process.env.TELEGRAM_BOT_TOKEN || c.bot; if (!bot || !c.channel) return false;
  return (await fetch(`https://api.telegram.org/bot${bot}/editMessageCaption`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: c.channel, message_id: msg, caption: text, parse_mode: "HTML" }) })).ok;
}
/** The same post with a new picture and new words. */
export async function editChannelPhoto(msg: number, text: string, png: ArrayBuffer): Promise<boolean> {
  const { data } = await sb.rpc("get_notify_config", { token: token() }), c = (data ?? {}) as { bot?: string; channel?: string }, bot = process.env.TELEGRAM_BOT_TOKEN || c.bot; if (!bot || !c.channel) return false;
  const f = new FormData(); f.set("chat_id", c.channel); f.set("message_id", String(msg)); f.set("media", JSON.stringify({ type: "photo", media: "attach://trade", caption: text, parse_mode: "HTML" })); f.set("trade", new Blob([png], { type: "image/png" }), "trade.png");
  return (await fetch(`https://api.telegram.org/bot${bot}/editMessageMedia`, { method: "POST", body: f })).ok;
}
/** A picture to the owner's own chat, as a file: a photo would be shrunk. */
export async function ownerFile(png: ArrayBuffer, name: string, caption: string): Promise<boolean> {
  const { data } = await sb.rpc("get_notify_config", { token: token() }), c = (data ?? {}) as { bot?: string; chat?: string }, bot = process.env.TELEGRAM_BOT_TOKEN || c.bot, chat = process.env.TELEGRAM_CHAT_ID || c.chat;
  if (!bot || !chat) return false;
  const f = new FormData(); f.set("chat_id", chat); f.set("caption", caption); f.set("document", new Blob([png], { type: "image/png" }), name);
  return (await fetch(`https://api.telegram.org/bot${bot}/sendDocument`, { method: "POST", body: f })).ok;
}
export const hasChannel = async () => !!((await sb.rpc("get_notify_config", { token: token() })).data as { channel?: string } | null)?.channel;

export async function addAlert(symbol: string, price: number, note: string, source = "kézi") {
  if (!CHART_INSTRUMENTS.some((i) => i.key === symbol)) throw new Error("Ismeretlen instrumentum");
  if (!(price > 0)) throw new Error("Hibás ár");
  const now = await rangeSince(symbol, Date.now() - 2 * 60 * 1000);
  const direction = price >= now.last ? "fölé" : "alá";
  const { data, error } = await sb.rpc("alert_write", { token: token(), op: "add", payload: { symbol, price, direction, note: note || null, source } });
  if (error) throw new Error(error.message);
  return { id: (data as { id: number }).id, symbol, price, direction, last: now.last };
}

export async function cancelAlert(id: number) {
  const { error } = await sb.rpc("alert_write", { token: token(), op: "cancel", payload: { id } });
  if (error) throw new Error(error.message);
}

const fmt = (x: number) => x.toLocaleString("hu-HU", { maximumFractionDigits: 2 });

export async function checkAlerts() {
  const { data, error } = await sb.from("alerts").select("*").eq("status", "aktív");
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as { id: number; created_at: string; last_checked: string | null; symbol: string; price: number; direction: string; note: string | null }[];
  if (!rows.length) return { active: 0, fired: 0 };
  let fired = 0;
  const checked: number[] = [];
  const bySym = new Map<string, typeof rows>();
  rows.forEach((r) => bySym.set(r.symbol, [...(bySym.get(r.symbol) ?? []), r]));
  for (const [sym, list] of bySym) {
    const since = Math.min(...list.map((a) => (a.last_checked ? new Date(a.last_checked).getTime() - 60_000 : new Date(a.created_at).getTime())));
    let rg: Range;
    try { rg = await rangeSince(sym, since); } catch { continue; }
    for (const a of list) {
      const p = Number(a.price);
      const hit = a.direction === "fölé" ? rg.high >= p : rg.low <= p;
      if (!hit) { checked.push(a.id); continue; }
      const label = CHART_INSTRUMENTS.find((i) => i.key === sym)?.label ?? sym;
      const sent = await telegram(`🔔 <b>${label}</b> elérte a ${fmt(p)} szintet (${a.direction === "fölé" ? "felfelé" : "lefelé"}).\nMost: ${fmt(rg.last)}${a.note ? `\n${a.note.replace(/[<>&]/g, "")}` : ""}\n— HRVT Trading riasztás`);
      if (!sent) { checked.push(a.id); continue; }
      await sb.rpc("alert_write", { token: token(), op: "fire", payload: { id: a.id, price: rg.last } });
      fired++;
    }
  }
  if (checked.length) await sb.rpc("alert_write", { token: token(), op: "checked", payload: { ids: checked } });
  return { active: rows.length, fired };
}
