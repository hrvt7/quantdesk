// The FTMO robot's own events (mt5/HRVT_FTMO.mq5 → robot_event → here) as messages for Ádám's private Telegram chat. No link and no account number in them.
import { NAMES } from "./names";
export type RobotEvent = { kind: "start" | "open" | "close" | "guard" | "test"; rule?: string; sym?: string; cur?: string; side?: number; lots?: number; price?: number; sl?: number; tp?: number; risk?: number; profit?: number; balance?: number; equity?: number; start?: number; state?: number };
const n = (v: number, d: number) => v.toLocaleString("hu-HU", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: "always" } as Intl.NumberFormatOptions);
const COIN: Record<string, string> = { ETH: "ETHEREUM", SOL: "SOLANA", XRP: "XRP", DOG: "DOGECOIN", ADA: "CARDANO", DOT: "POLKADOT", XLM: "STELLAR", LIN: "CHAINLINK", LNK: "CHAINLINK", LTC: "LITECOIN", AVA: "AVALANCHE" };
const coin = (s: string) => COIN[s.slice(0, 3).toUpperCase()] ?? s;
export function robotMsg(e: RobotEvent): string {
  const cur = e.cur === "EUR" ? "€" : e.cur === "USD" ? "$" : e.cur ?? "", m = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${n(Math.abs(v), 0)} ${cur}`, btc = /^BTC/i.test(e.sym ?? ""), px = (v?: number) => (v ? `${n(v, btc ? 0 : v < 1 ? 5 : v < 10 ? 3 : 2)} $` : "nincs"), reb = e.rule === "rebound", what = btc ? "BITCOIN" : reb ? coin(e.sym ?? "") : /^(XAU|GOLD)/i.test(e.sym ?? "") ? "ARANY" : e.sym ?? "", rule = NAMES[e.rule ?? ""] ?? e.rule ?? "";
  const all = e.balance != null && e.start ? `\nSzámla: ${n(e.balance, 0)} ${cur} (${m(e.balance - e.start)} az indulás óta)` : "";
  if (e.kind === "test") return "🤖 <b>FTMO-robot: próbaüzenet</b>\nAz értesítés működik. A robot még nem fut, ez nem kötés.";
  if (e.kind === "open") return `🤖 <b>FTMO-robot · ${what} ${(e.side ?? 0) > 0 ? "VÉTEL" : "ELADÁS"}</b>\nSzabály: ${rule}\nBelépő: ${px(e.price)} · méret: ${n(e.lots ?? 0, 2)} lot\nStop: ${px(e.sl)} · cél: ${reb ? "eladás 24 óra múlva" : px(e.tp)}\nKockázat: ${n(e.risk ?? 0, 0)} ${cur}${all}\nPróbaszámla, virtuális pénz.`;
  if (e.kind === "close") return `${(e.profit ?? 0) >= 0 ? "✅" : "🔻"} <b>FTMO-robot · ${what} lezárva: ${m(e.profit ?? 0)}</b>\nSzabály: ${rule}\nZáró ár: ${px(e.price)}${all}\nPróbaszámla, virtuális pénz.`;
  if (e.kind === "guard") return e.state === 3 ? `🏁 <b>FTMO-robot: megvan a cél</b>\nA robot lezárta a kötéseit és megállt.${all}` : e.state === 2 ? `⛔ <b>FTMO-robot: a teljes veszteséghatár közelében megállt</b>\nMagától nem indul újra.${all}` : `⏸ <b>FTMO-robot: mára megállt</b>\nA napi veszteséghatár közelében lezárta a kötéseit, holnap folytatja.${all}`;
  return `🤖 <b>FTMO-robot elindult</b>${all}\nInnentől minden nyitásról és zárásról itt szólok.`;
}
