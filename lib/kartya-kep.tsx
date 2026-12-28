// The share picture of one own position (1080 x 1920): the look of the channel's trade card, without any line under the chart (Dec 28, Ádám). Never a web address.
import * as React from "react";
import { ImageResponse } from "next/og";
import type { Bar } from "./market";
import { CODE, mkt } from "./elo/en";
import { FUNNEL } from "./elo/funnel";
import { GEIST } from "./elo/geist";
import { held } from "./elo/post";
import { amount, type Pos } from "./kartya";
const W = 1080, H = 1920, UP = "#2fd0bd", DN = "#ff6470", T = 1040, B = 1690, R = 892, INK = "#0b0a08", MUT = "#8f979b";
const uri = (s: string) => `data:image/svg+xml;base64,${Buffer.from(s).toString("base64")}`;
const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="230 150 540 700"><g fill="${INK}"><rect x="315" y="268" width="30" height="560" rx="15"/><rect x="252" y="352" width="156" height="392" rx="16"/><rect x="655" y="172" width="30" height="560" rx="15"/><rect x="592" y="256" width="156" height="392" rx="16"/><rect x="406" y="452" width="190" height="96"/></g></svg>`;
const clock = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t * 1000).toLocaleString("en-GB", { timeZone: "Europe/Budapest", ...o });
export const price = (v: number) => v.toLocaleString("en-US", v >= 10000 ? { maximumFractionDigits: 0 } : v >= 20 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { minimumFractionDigits: 4, maximumFractionDigits: 5 });
const TF: Record<number, string> = { 60: "1m", 300: "5m", 900: "15m", 3600: "1h" };
export type Look = "gyertya" | "vonal";
/** The chart as SVG. Everything outside the trade is quiet grey, the trade itself is in colour, and a line joins the entry to the exit as in the trading program. */
export function scene(p: Pos, bars: Bar[], look: Look = "gyertya") {
  const idx = (iso: string) => { const q = Date.parse(iso) / 1000; let k = 0; bars.forEach((b, i) => { if (b.time <= q) k = i; }); return k; }, a = idx(p.open), z = Math.max(a, idx(p.close)), w = (R - 36) / bars.length, X = (i: number) => 12 + (i + 0.5) * w;
  const top = Math.max(p.in, p.out, ...bars.map((q) => q.high)), bot = Math.min(p.in, p.out, ...bars.map((q) => q.low)), pad = (top - bot) * 0.1 || 1, hi = top + pad, lo = bot - pad, y = (v: number) => T + ((hi - v) / (hi - lo)) * (B - T), win = p.net >= 0, c = win ? UP : DN;
  const raw = (hi - lo) / 5, p10 = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((k) => k * p10).find((k) => k >= raw) ?? raw, ticks: { y: number; text: string }[] = [], hours: { x: number; text: string }[] = [];
  let s = `<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".34"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`;
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) { s += `<path d="M0 ${y(v)}H${R}" stroke="#fff" stroke-opacity=".07" stroke-width="2" stroke-dasharray="2 12" stroke-linecap="round"/>`; if (Math.abs(y(v) - y(p.in)) > 44 && Math.abs(y(v) - y(p.out)) > 44) ticks.push({ y: y(v), text: price(v) }); }
  const every = Math.max(1, Math.ceil(bars.length / 4)), days = bars[bars.length - 1].time - bars[0].time > 2.5 * 86400;
  for (let i = Math.floor(every / 2); i < bars.length; i += every) hours.push({ x: X(i), text: days ? clock(bars[i].time, { day: "numeric", month: "short" }) : clock(bars[i].time, { hour: "2-digit", minute: "2-digit" }) });
  const xa = X(a), xz = Math.max(X(z), xa + w), ye = y(p.in), yx = y(p.out), floor = B + 40;
  // the time of the trade as a soft column of light
  s += `<rect x="${xa}" y="${T - 30}" width="${xz - xa}" height="${floor - T + 30}" fill="url(#a)" opacity=".38"/>`;
  if (look === "vonal") {
    const pt = bars.map((q, j) => [X(j), y(q.close)] as const), line = (l: readonly (readonly [number, number])[]) => l.map(([px, py], k) => `${k ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`).join(""), mid = [[xa, ye] as const, ...pt.slice(a + 1, z), [xz, yx] as const];
    s += `<path d="${line(pt)}L${pt[pt.length - 1][0]} ${floor}L${pt[0][0]} ${floor}Z" fill="url(#n)"/><path d="${line(mid)}L${xz} ${floor}L${xa} ${floor}Z" fill="url(#a)"/>`;
    s += `<path d="${line(pt)}" fill="none" stroke="#aeb6bb" stroke-opacity=".55" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/><path d="${line(mid)}" fill="none" stroke="${c}" stroke-opacity=".22" stroke-width="18" stroke-linejoin="round" stroke-linecap="round"/><path d="${line(mid)}" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`;
  } else {
    bars.forEach((q, j) => { const m = X(j), on = j >= a && j <= z, up = q.close >= q.open, col = on ? (up ? UP : DN) : up ? "#7d868c" : "#474e54", u = y(Math.max(q.open, q.close)), d = y(Math.min(q.open, q.close)), bw = Math.max(5, Math.min(22, w * 0.7)); s += `<path d="M${m.toFixed(1)} ${y(q.high).toFixed(1)}V${y(q.low).toFixed(1)}" stroke="${col}" stroke-width="3" stroke-linecap="round"/><rect x="${(m - bw / 2).toFixed(1)}" y="${u.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(3, d - u).toFixed(1)}" rx="3" fill="${col}"/>`; });
    s += `<path d="M${xa} ${ye}L${xz} ${yx}" stroke="${c}" stroke-opacity=".25" stroke-width="14" stroke-linecap="round"/><path d="M${xa} ${ye}L${xz} ${yx}" stroke="#fff" stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round"/>`;
  }
  s += `<path d="M${xa} ${ye}H${R}" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-dasharray="2 10" stroke-linecap="round"/><path d="M${xz} ${yx}H${R}" stroke="${c}" stroke-opacity=".8" stroke-width="2" stroke-dasharray="2 10" stroke-linecap="round"/>`;
  s += `<circle cx="${xa}" cy="${ye}" r="26" fill="#fff" fill-opacity=".12"/><circle cx="${xa}" cy="${ye}" r="12" fill="#fff" stroke="#0a0b0d" stroke-width="5"/><circle cx="${xz}" cy="${yx}" r="30" fill="${c}" fill-opacity=".2"/><circle cx="${xz}" cy="${yx}" r="13" fill="${c}" stroke="#0a0b0d" stroke-width="5"/>`;
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`, ticks, hours, ye, yx, c };
}
export async function shareCard(p: Pos, bars: Bar[], sec: number, cur: string, look: Look = "gyertya"): Promise<ArrayBuffer> {
  const win = p.net >= 0, s = scene(p, bars, look), big = amount(p.net, cur), size = big.length <= 5 ? 330 : big.length === 6 ? 300 : big.length === 7 ? 262 : big.length === 8 ? 226 : 196;
  let ye = s.ye, yx = s.yx; if (Math.abs(ye - yx) < 66) { const mid = (ye + yx) / 2, d = ye <= yx ? -33 : 33; ye = mid + d; yx = mid - d; }   // the two price labels keep apart
  const day = clock(Date.parse(p.close) / 1000, { day: "numeric", month: "long" }), chip = (y: number, k: string, v: string, bg: string) => <div style={{ position: "absolute", left: R + 4, top: y - 31, width: W - R - 4, height: 62, background: bg, color: INK, display: "flex", flexDirection: "column", justifyContent: "center", paddingLeft: 14, borderRadius: "10px 0 0 10px" }}><span style={{ fontSize: 17, lineHeight: 1, opacity: 0.75 }}>{k}</span><span style={{ fontSize: v.length > 8 ? 26 : 30, lineHeight: 1.1, letterSpacing: -0.8 }}>{v}</span></div>;
  return new ImageResponse(<div style={{ width: W, height: H, display: "flex", position: "relative", background: "linear-gradient(180deg,#0d0f12 0%,#08090b 100%)", color: "#f3f5f4", fontFamily: "Geist" }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: 900, borderRadius: "0 0 72px 72px", display: "flex", background: win ? "linear-gradient(155deg,#ffe2a3 0%,#f6bd57 48%,#e8963a 100%)" : "linear-gradient(155deg,#f1efe9 0%,#d3d0c8 55%,#b3afa6 100%)", color: INK }}>
      <div style={{ position: "absolute", left: 72, right: 72, top: 262, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 38, letterSpacing: -0.6 }}><div style={{ display: "flex", alignItems: "center" }}><img src={uri(MARK)} width={48} height={62} style={{ marginRight: 18 }} />HRVT Trading</div><span>{day}</span></div>
      <div style={{ position: "absolute", left: 58, top: 398, display: "flex", fontFamily: "Funnel", fontSize: size, letterSpacing: -size * 0.045, lineHeight: 1 }}><span style={{ marginRight: size * 0.05 }}>{big[0]}</span><span>{big.slice(1)}</span></div>
      <div style={{ position: "absolute", left: 72, right: 72, top: 772, display: "flex", justifyContent: "space-between", alignItems: "baseline", fontFamily: "Funnel", fontSize: 44, letterSpacing: -0.9, lineHeight: 1 }}><span>{`${p.fills[0].sym.replace(/[^A-Za-z0-9]+.*$/, "").toUpperCase()} ${p.side === "buy" ? "BUY" : "SELL"} ${+p.lots.toFixed(2)}`}</span><span>{held(p.open, p.close)}</span></div>
    </div>
    <img src={uri(s.svg)} width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }} />
    <div style={{ position: "absolute", left: 72, top: 948, display: "flex", fontSize: 26, color: MUT }}>{`${CODE[p.key] ?? mkt(p.key)}, ${TF[sec]}`}</div>
    {s.ticks.map((k) => <div key={k.y} style={{ position: "absolute", left: R + 20, top: k.y - 17, display: "flex", fontSize: 26, color: MUT, letterSpacing: -0.6 }}>{k.text}</div>)}
    {s.hours.map((k) => <div key={k.x} style={{ position: "absolute", left: k.x - 80, top: B + 52, width: 160, display: "flex", justifyContent: "center", fontSize: 27, color: MUT }}>{k.text}</div>)}
    {chip(ye, "Opened", price(p.in), "#f3f5f4")}{chip(yx, "Closed", price(p.out), s.c)}
  </div>, { width: W, height: H, fonts: [{ name: "Geist", data: Buffer.from(GEIST, "base64"), weight: 400 }, { name: "Funnel", data: Buffer.from(FUNNEL, "base64"), weight: 400 }] }).arrayBuffer();
}
