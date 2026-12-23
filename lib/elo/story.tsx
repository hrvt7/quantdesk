// The share picture of one closed trade (1080 x 1920, Instagram story and the channel). Gold for a win, stone for a loss; below it the real
// chart with price and time axis, where the trade was opened and closed and what happened in between. Made for every closed trade, losers too.
// It always says "paper account" and the record so far: one trade alone would say too much. Never a web address (Dec 23, Ádám).
import * as React from "react";
import { ImageResponse } from "next/og";
import type { Bar } from "../market";
import { CODE, fpx, mkt } from "./en";
import { FUNNEL } from "./funnel";
import { GEIST } from "./geist";
import { held, type PostTrade } from "./post";
const W = 1080, H = 1920, UP = "#2fbfae", DN = "#f0616a", T = 1010, B = 1545, R = 900, INK = "#0b0a08";
const uri = (s: string) => `data:image/svg+xml;base64,${Buffer.from(s).toString("base64")}`;
const mark = (a: string, b: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="230 150 540 700"><g fill="${a}"><rect x="315" y="268" width="30" height="560" rx="15"/><rect x="252" y="352" width="156" height="392" rx="16"/></g><g fill="${b}"><rect x="655" y="172" width="30" height="560" rx="15"/><rect x="592" y="256" width="156" height="392" rx="16"/><rect x="406" y="452" width="190" height="96"/></g></svg>`;
const clock = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t * 1000).toLocaleString("en-GB", { timeZone: "Europe/Vienna", ...o }), hm = (t: number) => clock(t, { hour: "2-digit", minute: "2-digit" });
type Tag = { y: number; text: string };
/** Real candles only: from a little before the entry to the candle of the exit. */
export function scene(t: PostTrade, bars: Bar[]) {
  const e = Number(t.entry), x = Number(t.exit), idx = (q: number) => { let k = 0; bars.forEach((b, i) => { if (b.time <= q) k = i; }); return k; }, a = idx(Date.parse(t.opened_at) / 1000), z = Math.max(a, idx(Date.parse(t.closed_at!) / 1000)), before = Math.max(12, Math.round((z - a) * 0.6)), from = Math.max(0, a - before), v = bars.slice(from, z + 1), n = v.length + 2, w = R / n, X = (i: number) => (i - from + 0.5) * w;
  const hi = Math.max(e, x, ...v.map((q) => q.high)), lo = Math.min(e, x, ...v.map((q) => q.low)), y = (p: number) => T + ((hi - p) / (hi - lo || 1)) * (B - T), win = (t.side === "buy" ? x - e : e - x) >= 0, c = win ? UP : DN;
  const raw = (hi - lo) / 5, p10 = 10 ** Math.floor(Math.log10(raw || 1)), step = [1, 2, 2.5, 5, 10].map((k) => k * p10).find((k) => k >= raw) ?? raw, ticks: Tag[] = [];
  let s = ""; const g0 = e - Number(fpx(t.symbol, e).replace(/,/g, ""));   // gridlines on round printed prices
  for (let p = Math.ceil((lo - g0) / step) * step + g0; p <= hi; p += step) { s += `<path d="M0 ${y(p)}H${R}" stroke="#fff" stroke-opacity=".07" stroke-width="2"/>`; if (Math.abs(y(p) - y(e)) > 40 && Math.abs(y(p) - y(x)) > 40) ticks.push({ y: y(p), text: fpx(t.symbol, p) }); }
  const hours: { x: number; text: string }[] = [], every = Math.max(1, Math.ceil(v.length / 4)), days = v[v.length - 1].time - v[0].time > 2.5 * 86400;
  for (let i = Math.floor(every / 2); i < v.length; i += every) { const m = (i + 0.5) * w; s += `<path d="M${m} ${T - 30}V${B + 26}" stroke="#fff" stroke-opacity=".05" stroke-width="2"/>`; hours.push({ x: m, text: days ? clock(v[i].time, { day: "numeric", month: "short" }) : hm(v[i].time) }); }
  s += `<rect x="${X(a)}" y="${Math.min(y(e), y(x))}" width="${R - X(a)}" height="${Math.abs(y(e) - y(x))}" fill="${c}" fill-opacity=".14"/>`;
  v.forEach((q, j) => { const m = (j + 0.5) * w, col = q.close >= q.open ? UP : DN, u = y(Math.max(q.open, q.close)), d = y(Math.min(q.open, q.close)); s += `<g opacity="${j + from < a ? 0.5 : 1}"><path d="M${m} ${y(q.high)}V${y(q.low)}" stroke="${col}" stroke-width="${Math.min(4, Math.max(2, w * 0.12))}"/><rect x="${m - w * 0.36}" y="${u}" width="${w * 0.72}" height="${Math.max(2.5, d - u)}" rx="2" fill="${col}"/></g>`; });
  s += `<path d="M${X(a)} ${y(e)}H${R}" stroke="#fff" stroke-width="3" stroke-dasharray="3 11" stroke-linecap="round"/><path d="M${X(z)} ${y(x)}H${R}" stroke="${c}" stroke-width="3" stroke-dasharray="3 11" stroke-linecap="round"/><circle cx="${X(a)}" cy="${y(e)}" r="13" fill="#fff" stroke="#0a0b0d" stroke-width="6"/><circle cx="${X(z)}" cy="${y(x)}" r="13" fill="${c}" stroke="#0a0b0d" stroke-width="6"/>`;
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`, ticks, hours, ye: y(e), yx: y(x), xa: X(a), c };
}
export async function story(t: PostTrade, bars: Bar[], all: PostTrade[]): Promise<ArrayBuffer> {
  const p = Number(t.pnl), win = p >= 0, s = scene(t, bars), done = all.filter((x) => x.closed_at), won = done.filter((x) => Number(x.pnl) > 0).length, big = `${win ? "+" : "−"}$${Math.abs(Math.round(p)).toLocaleString("en-US")}`, size = big.length <= 5 ? 330 : big.length === 6 ? 300 : big.length === 7 ? 262 : 226;
  // the two price labels keep apart when entry and exit are close
  let ye = s.ye, yx = s.yx; if (Math.abs(ye - yx) < 66) { const mid = (ye + yx) / 2, d = ye <= yx ? -33 : 33; ye = mid + d; yx = mid - d; }
  const day = clock(Date.parse(t.closed_at!) / 1000, { day: "numeric", month: "long" }), chip = (y: number, k: string, v: string, bg: string, fg: string) => <div style={{ position: "absolute", left: R + 4, top: y - 31, width: W - R - 4, height: 62, background: bg, color: fg, display: "flex", flexDirection: "column", justifyContent: "center", paddingLeft: 16, borderRadius: "10px 0 0 10px" }}><span style={{ fontSize: 17, lineHeight: 1, opacity: 0.75 }}>{k}</span><span style={{ fontSize: 30, lineHeight: 1.1, letterSpacing: -0.8 }}>{v}</span></div>;
  return new ImageResponse(<div style={{ width: W, height: H, display: "flex", position: "relative", background: "#0a0b0d", color: "#f3f5f4", fontFamily: "Geist" }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: 900, borderRadius: "0 0 72px 72px", display: "flex", background: win ? "linear-gradient(155deg,#ffe2a3 0%,#f6bd57 48%,#e8963a 100%)" : "linear-gradient(155deg,#f1efe9 0%,#d3d0c8 55%,#b3afa6 100%)", color: INK }}>
      <div style={{ position: "absolute", left: 72, right: 72, top: 262, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 38, letterSpacing: -0.6 }}><div style={{ display: "flex", alignItems: "center" }}><img src={uri(mark(INK, INK))} width={48} height={62} style={{ marginRight: 18 }} />HRVT Trading</div><span>{day}</span></div>
      <div style={{ position: "absolute", left: 58, top: 398, display: "flex", fontFamily: "Funnel", fontSize: size, letterSpacing: -size * 0.045, lineHeight: 1 }}>{big}</div>
      <div style={{ position: "absolute", left: 72, right: 72, top: 758, display: "flex", justifyContent: "space-between", alignItems: "baseline", fontFamily: "Funnel", fontSize: 58, letterSpacing: -1.6, lineHeight: 1 }}><span>{`${mkt(t.symbol)} ${t.side === "buy" ? "long" : "short"}`}</span><span>{held(t.opened_at, t.closed_at!)}</span></div>
    </div>
    <img src={uri(s.svg)} width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }} />
    <div style={{ position: "absolute", left: 72, top: 930, display: "flex", fontSize: 26, color: "#8f979b" }}>{`${CODE[t.symbol] ?? t.symbol}, ${t.timeframe}`}</div>
    {s.ticks.map((k) => <div key={k.y} style={{ position: "absolute", left: R + 20, top: k.y - 17, display: "flex", fontSize: 27, color: "#8f979b", letterSpacing: -0.6 }}>{k.text}</div>)}
    {s.hours.map((k) => <div key={k.x} style={{ position: "absolute", left: k.x - 80, top: B + 34, width: 160, display: "flex", justifyContent: "center", fontSize: 27, color: "#8f979b" }}>{k.text}</div>)}
    {chip(ye, "Opened", fpx(t.symbol, Number(t.entry)), "#f3f5f4", INK)}{chip(yx, "Closed", fpx(t.symbol, Number(t.exit)), s.c, INK)}
    <div style={{ position: "absolute", left: 72, right: 72, top: 1642, display: "flex", justifyContent: "space-between", fontSize: 30, color: "#a4acae" }}><span>AI trader, paper account</span><span>{`${won} won, ${done.length - won} lost so far`}</span></div>
  </div>, { width: W, height: H, fonts: [{ name: "Geist", data: Buffer.from(GEIST, "base64"), weight: 400 }, { name: "Funnel", data: Buffer.from(FUNNEL, "base64"), weight: 400 }] }).arrayBuffer();
}
