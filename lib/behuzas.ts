import type { Trade } from "./naplo";

/** Reads a trade history a trader exported: the MT5 or MT4 report (HTML), or a CSV. Runs in the browser, nothing is sent anywhere. */
export type Clock = "szerver" | "magyar" | "utc";
export type Read = { trades: Trade[]; skipped: number; cur: string | null; kind: "MT5" | "MT4" | "CSV"; error?: string };
export const MAX = 5000;
const ZONE: Record<Clock, string> = { szerver: "Europe/Athens", magyar: "Europe/Budapest", utc: "UTC" };

export function decode(b: ArrayBuffer): string {
  const u = new Uint8Array(b), wide = (u[0] === 0xff && u[1] === 0xfe) || (u.length > 3 && u[1] === 0 && u[3] === 0); if (wide) return new TextDecoder("utf-16le").decode(b).replace(/^\uFEFF/, "");
  if (u[0] === 0xfe && u[1] === 0xff) return new TextDecoder("utf-16be").decode(b).replace(/^\uFEFF/, "");
  try { return new TextDecoder("utf-8", { fatal: true }).decode(b).replace(/^\uFEFF/, ""); } catch { return new TextDecoder("windows-1250").decode(b); }
}
/** 1 234.56 · 1,234.56 · 1.234,56 · −12,3 · (12.30) · $5 */
export function number(s: string | undefined): number | null {
  if (s == null) return null; let x = s.replace(/[\s\u00a0\u202f']/g, "").replace(/[−–]/g, "-"); if (/^\(.*\)$/.test(x)) x = "-" + x.slice(1, -1); x = x.replace(/[^\d.,+-]/g, ""); if (!/\d/.test(x)) return null;
  const c = x.lastIndexOf(","), d = x.lastIndexOf("."); if (c >= 0 && d >= 0) x = c > d ? x.replace(/\./g, "").replace(",", ".") : x.replace(/,/g, ""); else if (c >= 0) x = (x.match(/,/g)!.length > 1) ? x.replace(/,/g, "") : x.replace(",", ".");
  const n = Number(x); return Number.isFinite(n) ? n : null;
}
/** The wall clock of a zone as a real moment. A time with its own offset or Z is taken as it is. */
export function moment(s: string | undefined, zone: string): string | null {
  if (!s) return null; const t = s.trim(); if (/\d[T ]\d.*(Z|[+-]\d\d:?\d\d)$/i.test(t)) { const v = Date.parse(t.replace(" ", "T")); return Number.isNaN(v) ? null : new Date(v).toISOString(); }
  const m = t.match(/^(\d{4})[.\-/ ]+(\d{1,2})[.\-/ ]+(\d{1,2})\.?(?:[T ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/), e = m ? null : t.match(/^(\d{1,2})([./-])(\d{1,2})[./-](\d{4})(?:[T ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/); if (!m && !e) return null;
  // 05.12.2026 is day first; 12/27/2026 can only be month first; an unclear one with slashes is read day first
  const [y, mo, d, h, mi, se] = m ? [m[1], m[2], m[3], m[4], m[5], m[6]].map((x) => +(x ?? 0)) : (() => { const a = +e![1], b = +e![3], us = b > 12; return [+e![4], us ? a : b, us ? b : a, +(e![5] ?? 0), +(e![6] ?? 0), +(e![7] ?? 0)]; })();
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23) return null; const wall = Date.UTC(y, mo - 1, d, h, mi, se); if (Number.isNaN(wall)) return null;
  const off = (v: number) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(v).map((x) => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - v; };
  let v = wall - off(wall); v = wall - off(v); return new Date(v).toISOString();
}
const side = (s: string | undefined): Trade["side"] | null => { const x = (s ?? "").trim().toLowerCase(); return /limit|stop/.test(x) ? null : /^(buy|long|vétel|vetel|vesz|b)\b/.test(x) ? "buy" : /^(sell|short|eladás|eladas|elad|s)\b/.test(x) ? "sell" : null; };
const CUR = /\b(EUR|USD|GBP|CHF|HUF|PLN|CZK|JPY|AUD|CAD)\b/;

type Raw = Record<"id" | "sym" | "side" | "lots" | "open" | "in" | "sl" | "tp" | "close" | "out" | "fee" | "swap" | "pnl" | "magic", string | undefined>;
function build(r: Partial<Raw>, i: number, zone: string): Trade | null {
  const s = side(r.side), open = moment(r.open, zone), close = moment(r.close, zone), a = number(r.in), z = number(r.out), pnl = number(r.pnl), sym = r.sym?.trim();
  if (!s || !sym || !open || !close || close < open || a == null || z == null || pnl == null) return null;
  const sl = number(r.sl), tp = number(r.tp); return { id: `f${r.id?.trim() || i}`, sym, side: s, lots: number(r.lots) ?? 0, open, close, in: a, out: z, sl: sl || undefined, tp: tp || undefined, pnl, fee: number(r.fee) ?? 0, swap: number(r.swap) ?? 0 };
}
const text = (h: string) => h.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&minus;/g, "-").replace(/&amp;/g, "&").trim();
const DATE = /^\d{4}\.\d{2}\.\d{2} \d{2}:\d{2}/;
/** Report rows are told apart by their shape, not by the headings, so the language of the terminal does not matter. */
function html(src: string, zone: string): Read {
  const out: Trade[] = []; let skipped = 0, kind: Read["kind"] = "MT5"; const cur = text(src.slice(0, 20000).replace(/<\/t[dh]>/g, " ")).match(CUR)?.[1] ?? null;
  for (const [, row] of src.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const c = [...row.matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/gi)].filter((x) => !/class\s*=\s*["']?[^"'>]*hidden/i.test(x[1])).map((x) => text(x[2])); let r: Partial<Raw> | null = null;
    if (c.length >= 13 && DATE.test(c[0]) && /^\d+$/.test(c[1]) && DATE.test(c[8])) r = { open: c[0], id: c[1], sym: c[2], side: c[3], lots: c[4], in: c[5], sl: c[6], tp: c[7], close: c[8], out: c[9], fee: c[10], swap: c[11], pnl: c[12] };
    else if (c.length >= 14 && /^\d+$/.test(c[0]) && DATE.test(c[1]) && DATE.test(c[8])) { kind = "MT4"; r = { id: c[0], open: c[1], side: c[2], lots: c[3], sym: c[4], in: c[5], sl: c[6], tp: c[7], close: c[8], out: c[9], fee: String((number(c[10]) ?? 0) + (number(c[11]) ?? 0)), swap: c[12], pnl: c[13] }; }
    if (!r) continue; const t = build(r, out.length, zone); if (t) out.push(t); else skipped++;
  }
  return { trades: out, skipped, cur, kind };
}
function cells(line: string, d: string) { const out: string[] = []; let v = "", q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (c === '"') { if (q && line[i + 1] === '"') { v += c; i++; } else q = !q; } else if (c === d && !q) { out.push(v); v = ""; } else v += c; } return [...out, v].map((x) => x.trim()); }
const NAMES: [keyof Raw, RegExp][] = [
  ["id", /^(ticket|position|position id|order|order id|trade id|id|jegy|pozíció)$/], ["sym", /^(symbol|instrument|item|market|asset|ticker|szimbólum|piac|instrumentum)$/], ["side", /^(type|side|direction|action|buy\/sell|típus|irány)$/], ["lots", /^(volume|lots?|size|quantity|qty|amount|mennyiség|lot|méret)$/],
  ["open", /^(open time|opened|opened at|entry time|entry date|open date|date opened|time open|nyitás|nyitás ideje|time)$/], ["close", /^(close time|closed|closed at|exit time|exit date|close date|date closed|time close|zárás|zárás ideje)$/],
  ["in", /^(open price|entry price|entry|avg entry|price open|nyitóár|belépő|belépő ár|price)$/], ["out", /^(close price|exit price|exit|avg exit|price close|záróár|kilépő|kilépő ár)$/], ["sl", /^(s\s*\/\s*l|sl|stop loss|stop|stoploss)$/], ["tp", /^(t\s*\/\s*p|tp|take profit|target|takeprofit|cél)$/],
  ["fee", /^(commissions?|fees?|costs?|jutalék|díj)$/], ["swap", /^(swap|rollover|financing)$/], ["pnl", /^(profit|pnl|p&l|p\/l|net profit|gross profit|realized pnl|profit\/loss|eredmény|nyereség)$/]];
function csv(src: string, zone: string): Read {
  const lines = src.split(/\r?\n/).filter((x) => x.trim()), bad = (error: string): Read => ({ trades: [], skipped: 0, cur: null, kind: "CSV", error });
  let at = -1, d = ","; const col: Partial<Record<keyof Raw, number>> = {};
  for (let i = 0; i < Math.min(lines.length, 40) && at < 0; i++) for (const x of [";", "\t", ","]) {
    const h = cells(lines[i], x).map((c) => c.toLowerCase().replace(/_/g, " ").replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim()); if (h.filter((c) => NAMES.some(([, r]) => r.test(c))).length < 4) continue; at = i; d = x;
    h.forEach((c, j) => { for (const [k, r] of NAMES) if (r.test(c)) { if (col[k] == null) col[k] = j; else if (c === "time" || (k === "open" && col.close == null)) col.close ??= j; else if (c === "price") col.out ??= j; return; } });
    // "Open" and "Close" alone mean a time in some exports and a price in others: the first row decides
    const first = lines[i + 1] ? cells(lines[i + 1], x) : []; for (const [w, tm, pr] of [["open", "open", "in"], ["close", "close", "out"]] as const) { const j = h.indexOf(w); if (j >= 0) { const isT = moment(first[j], "UTC") != null; col[isT ? tm : pr] = j; } } break;
  }
  if (at < 0) return bad("Nem találtam fejlécet a fájlban. Kell benne legalább: piac, irány, nyitás és zárás ideje, nyitó- és záróár, eredmény.");
  const need: [keyof Raw, string][] = [["sym", "piac"], ["side", "irány"], ["open", "nyitás ideje"], ["close", "zárás ideje"], ["in", "nyitóár"], ["out", "záróár"], ["pnl", "eredmény"]], miss = need.filter(([k]) => col[k] == null).map(([, n]) => n); if (miss.length) return bad(`Hiányzik ez az oszlop: ${miss.join(", ")}.`);
  const out: Trade[] = []; let skipped = 0;
  for (const l of lines.slice(at + 1)) { const c = cells(l, d), r: Partial<Raw> = {}; for (const [k, j] of Object.entries(col)) r[k as keyof Raw] = c[j as number]; const t = build(r, out.length, zone); if (t) out.push(t); else skipped++; }
  return { trades: out, skipped, cur: lines[at].match(CUR)?.[1] ?? null, kind: "CSV" };
}
export function readTrades(src: string, clock: Clock): Read {
  const r = /<t(able|r|d)[\s>]/i.test(src) ? html(src, ZONE[clock]) : csv(src, ZONE[clock]); if (r.error) return r;
  const seen = new Set<string>(), one = r.trades.filter((t) => { const k = `${t.id}|${t.open}|${t.close}|${t.pnl}`; return seen.has(k) ? false : (seen.add(k), true); }), ids = new Map<string, number>();
  const uniq = one.map((t) => { const n = (ids.get(t.id) ?? 0) + 1; ids.set(t.id, n); return n > 1 ? { ...t, id: `${t.id}-${n}` } : t; }).sort((a, b) => a.open.localeCompare(b.open));
  if (!uniq.length) return { ...r, trades: [], error: "Nem találtam benne lezárt kötést." };
  return { ...r, trades: uniq.slice(-MAX) };
}
