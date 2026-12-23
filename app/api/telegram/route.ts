// Telegram chat with the AI analyst. Telegram calls this webhook for every message to the bot; only the owner's
// chat (the one notifications go to) is answered. The reply comes from the same analyst as the site's AI panel.
import { createHash } from "node:crypto";
import { after } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";

export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const maxDuration = 120;

const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
type Chat = { id?: number; type?: string; title?: string };
const scan = () => process.env.SCAN_TOKEN || "";
const secret = () => createHash("sha256").update(`tg:${scan()}`).digest("hex").slice(0, 48);
const SITE = "https://quantdesk-sigma.vercel.app";

async function cfg() {
  const { data } = await sb.rpc("get_notify_config", { token: scan() });
  const c = (data ?? {}) as { bot?: string; chat?: string };
  return { bot: process.env.TELEGRAM_BOT_TOKEN || c.bot, chat: process.env.TELEGRAM_CHAT_ID || c.chat };
}

async function tg(bot: string, method: string, body: unknown) {
  return fetch(`https://api.telegram.org/bot${bot}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
}

async function send(bot: string, chat: string | number, text: string) {
  for (let i = 0; i < text.length; i += 3800) {
    const r = await tg(bot, "sendMessage", { chat_id: chat, text: text.slice(i, i + 3800), disable_web_page_preview: true });
    if (!r.ok) throw new Error(`telegram ${r.status} ${(await r.text()).slice(0, 120)}`);
  }
}

/** Short history so follow-up questions work (kept in memory while the function instance is warm). */
const history: { role: "user" | "assistant"; content: string }[] = [];

async function prices() {
  try {
    const r = await fetch("https://data-api.binance.vision/api/v3/ticker/price?symbols=%5B%22BTCUSDT%22,%22ETHUSDT%22,%22PAXGUSDT%22,%22EURUSDT%22%5D");
    const j = (await r.json()) as { symbol: string; price: string }[];
    const g = await fetch("https://www.okx.com/api/v5/market/ticker?instId=XAU-USDT-SWAP").then((x) => x.json()).catch(() => null) as { data?: { last: string }[] } | null;
    return { ...Object.fromEntries(j.map((x) => [x.symbol, +x.price])), ...(g?.data?.[0] ? { XAUUSD: +g.data[0].last } : {}) };
  } catch { return {}; }
}

async function answer(bot: string, chat: string, text: string) {
  await tg(bot, "sendChatAction", { chat_id: chat, action: "typing" });
  history.push({ role: "user", content: text });
  while (history.length > 12) history.shift();
  try {
    const r = await fetch(`${SITE}/api/agent`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: history, context: { source: "telegram", note: "A felhasználó Telegramon kérdez, telefonon olvassa: válaszolj röviden, tagolt sima szöveggel, markdown-táblázat nélkül.", live_prices_usd: await prices(), now: new Date().toISOString() } }) });
    const j = (await r.json()) as { text?: string };
    const out = (j.text || "Nem jött válasz az elemzőtől.").replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#+\s*/gm, "");
    history.push({ role: "assistant", content: out });
    await send(bot, chat, out);
  } catch (e) {
    await send(bot, chat, `Az elemző most nem érhető el (${String(e).slice(0, 120)}).`);
  }
}

export async function POST(req: Request) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== secret()) return new Response("unauthorized", { status: 401 });
  const u = (await req.json().catch(() => ({}))) as { message?: { chat?: { id?: number }; text?: string; message_id?: number; forward_origin?: { type?: string; chat?: Chat } }; channel_post?: { chat?: Chat }; my_chat_member?: { chat?: Chat; from?: { id?: number }; new_chat_member?: { status?: string; can_post_messages?: boolean } } };
  // a post in a channel the bot is already an admin of: connected if the owner created that channel
  if (u.channel_post?.chat?.id) {
    const ch = u.channel_post.chat, { bot, chat } = await cfg(), now = ((await sb.rpc("get_notify_config", { token: scan() })).data as { channel?: string } | null)?.channel;
    if (!bot || !chat || now) return Response.json({ ok: true });
    const a = (await (await tg(bot, "getChatAdministrators", { chat_id: ch.id })).json()) as { result?: { status?: string; user?: { id?: number } }[] };
    if (!a.result?.some((x) => x.status === "creator" && String(x.user?.id) === String(chat))) return Response.json({ ok: true, owner: false });
    const { error } = await sb.rpc("set_channel", { token: scan(), id: String(ch.id) });
    await send(bot, chat, error ? `A csatornát nem sikerült elmenteni (${error.message.slice(0, 80)}).` : `✓ „${ch.title ?? "Csatorna"}” bekötve. Mostantól ide megy ki az élő AI-számla minden nyitása és zárása.`).catch(() => null);
    return Response.json({ ok: true, channel: error ? "error" : "saved" });
  }
  // the public channel: connected when the owner (nobody else) makes the bot an admin there, or forwards one of its posts here
  const mc = u.my_chat_member, fw = u.message?.forward_origin;
  if (mc?.chat?.type === "channel" || (fw?.type === "channel" && fw.chat?.id)) {
    const { bot, chat } = await cfg(), who = mc ? mc.from?.id : u.message?.chat?.id, ch = (mc ? mc.chat : fw!.chat)!;
    if (!bot || !chat || String(who) !== String(chat)) return Response.json({ ok: true, owner: false });
    if (mc && !(mc.new_chat_member?.status === "administrator" && mc.new_chat_member.can_post_messages)) {
      const now = ((await sb.rpc("get_notify_config", { token: scan() })).data as { channel?: string } | null)?.channel;
      if (now === String(ch.id)) await sb.rpc("set_channel", { token: scan(), id: null });
      await send(bot, chat, `A(z) „${ch.title ?? "csatorna"}” csatornába most nem tudok írni. Kell hozzá az admin jog és az üzenetek közzététele.`).catch(() => null);
      return Response.json({ ok: true, channel: "off" });
    }
    const { error } = await sb.rpc("set_channel", { token: scan(), id: String(ch.id) });
    await send(bot, chat, error ? `A csatornát nem sikerült elmenteni (${error.message.slice(0, 80)}).` : `✓ „${ch.title ?? "Csatorna"}” bekötve. Mostantól ide megy ki az élő AI-számla minden nyitása és zárása.`).catch(() => null);
    return Response.json({ ok: true, channel: error ? "error" : "saved" });
  }
  const m = u.message;
  if (!m?.text || !m.chat?.id) return Response.json({ ok: true });
  const { bot, chat } = await cfg();
  if (!bot || !chat || String(m.chat.id) !== String(chat)) return Response.json({ ok: true, owner: false, bot: !!bot, chat: !!chat });   // only the owner's chat
  const text = m.text.trim();
  if (text === "/start" || text === "/help") {
    after(() => send(bot, chat, "Kérdezz bármit a rendszerről vagy a piacról, az AI elemző válaszol: számlák, nyitott kötések, stratégiák, jelzések, árak.\nPélda: Hogy állnak a számlák? · Miért nyitott a BTC-kötés? · Melyik stratégia a legjobb eddig?\nDemó, nem befektetési tanács."));
    return Response.json({ ok: true });
  }
  // API keys without passing them through any chat log: "/kulcs twelvedata ABC123" → stored in Supabase (private), message deleted
  const km = text.match(/^\/kulcs\s+(twelvedata|coinalyze)\s+(\S{8,200})$/i);
  if (km || /^\/kulcs\b/i.test(text)) {
    if (m.message_id) await tg(bot, "deleteMessage", { chat_id: chat, message_id: m.message_id }).catch(() => null);
    if (!km) { const r = await send(bot, chat, "Formátum: /kulcs twelvedata IDE_A_KULCS  (vagy: /kulcs coinalyze ...). Az üzenetedet töröltem.").then(() => "sent", (e) => String(e).slice(0, 80)); return Response.json({ ok: true, kulcs: "format", r }); }
    const { error } = await sb.rpc("set_api_key", { token: scan(), name: km[1].toLowerCase(), val: km[2] });
    await send(bot, chat, error ? `Nem sikerült elmenteni (${error.message.slice(0, 80)}). Az üzenetedet töröltem.` : `✓ ${km[1]} kulcs elmentve (titkosan, a szerveren). Az üzenetedet töröltem a chatből.`).catch(() => null);
    return Response.json({ ok: true, kulcs: error ? "error" : "saved" });
  }
  if (text === "/uj") { history.length = 0; after(() => send(bot, chat, "Új beszélgetés.")); return Response.json({ ok: true }); }
  after(() => answer(bot, chat, text));
  return Response.json({ ok: true });
}

// one-off setup, called with the scan token: points the bot's webhook here
export async function GET(req: Request) {
  if (!scan() || req.headers.get("x-scan-token") !== scan()) return new Response("unauthorized", { status: 401 });
  const { bot } = await cfg();
  if (!bot) return Response.json({ ok: false, error: "nincs bot" });
  const r = await tg(bot, "setWebhook", { url: `${SITE}/api/telegram`, secret_token: secret(), allowed_updates: ["message", "my_chat_member", "channel_post"] });
  await tg(bot, "setMyCommands", { commands: [{ command: "uj", description: "Új beszélgetés" }, { command: "help", description: "Mit kérdezhetek?" }] });
  // can the bot write to the connected channel?
  const ch = ((await sb.rpc("get_notify_config", { token: scan() })).data as { channel?: string } | null)?.channel, me = ch ? ((await (await tg(bot, "getMe", {})).json()) as { result?: { id?: number } }).result?.id : null;
  const m = me ? ((await (await tg(bot, "getChatMember", { chat_id: ch, user_id: me })).json()) as { result?: { status?: string; can_post_messages?: boolean } }).result : null;
  return Response.json({ ...(await r.json()), channel: ch ? { status: m?.status ?? null, canPost: m?.can_post_messages ?? false } : null });
}
