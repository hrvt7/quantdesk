// A tall share picture of one closed trade (1080 x 1920, Instagram story). Made for every closed trade, winners and losers alike,
// and always with the record of the whole account and the words "paper account": one trade alone would say too much.
import * as React from "react";
import { ImageResponse } from "next/og";
import type { Bar } from "../market";
import { CODE, fpx } from "./en";
import { GEIST } from "./geist";
import { held, type PostTrade } from "./post";
const W = 1080, H = 1920, UP = "#35d0bd", DN = "#ff6b6b", T = 905, B = 1310;
const uri = (s: string) => `data:image/svg+xml;base64,${Buffer.from(s).toString("base64")}`;
const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="230 150 540 700"><g fill="#F6F4EE"><rect x="315" y="268" width="30" height="560" rx="15"/><rect x="252" y="352" width="156" height="392" rx="16"/></g><g fill="#F2B95A"><rect x="655" y="172" width="30" height="560" rx="15"/><rect x="592" y="256" width="156" height="392" rx="16"/><rect x="406" y="452" width="190" height="96"/></g></svg>`;
/** The candles run off both edges of the picture; between entry and exit they are lit, the rest stays in the dark. */
function scene(t: PostTrade, bars: Bar[], c: string) {
  const e = Number(t.entry), x = Number(t.exit), o = Date.parse(t.opened_at) / 1000, z = Date.parse(t.closed_at!) / 1000, idx = (q: number) => { let k = 0; bars.forEach((b, i) => { if (b.time <= q) k = i; }); return k; }, a = idx(o), b = Math.max(a + 1, idx(z)), side = Math.max(6, Math.round((b - a) * 0.55)), from = a - side, n = b - a + 1 + side + Math.max(3, Math.round(side * 0.5)), w = W / n, X = (i: number) => (i - from + 0.5) * w;
  const v = bars.slice(Math.max(0, from), b + 1), hi = Math.max(e, x, ...v.map((q) => q.high)), lo = Math.min(e, x, ...v.map((q) => q.low)), y = (p: number) => T + ((hi - p) / (hi - lo || 1)) * (B - T);
  let s = `<defs><radialGradient id="g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${c}" stop-opacity=".26"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><ellipse cx="540" cy="640" rx="820" ry="560" fill="url(#g)"/>`;
  s += `<rect x="${X(a)}" y="${Math.min(y(e), y(x))}" width="${X(b) - X(a)}" height="${Math.max(2, Math.abs(y(e) - y(x)))}" fill="${c}" fill-opacity=".16"/>`;
  bars.forEach((q, i) => { if (i < from || i > b) return; const on = i >= a, col = on ? (q.close >= q.open ? UP : DN) : "#4a5054", m = X(i), u = y(Math.max(q.open, q.close)), d = y(Math.min(q.open, q.close)); s += `<g opacity="${on ? 1 : 0.55}"><path d="M${m} ${y(q.high)}V${y(q.low)}" stroke="${col}" stroke-width="${Math.min(6, Math.max(2, w * 0.13))}" stroke-linecap="round"/><rect x="${m - w * 0.34}" y="${u}" width="${w * 0.68}" height="${Math.max(3, d - u)}" rx="${Math.min(4, w * 0.1)}" fill="${col}"/></g>`; });
  s += `<path d="M0 ${y(e)}H${W}" stroke="#fff" stroke-opacity=".75" stroke-width="3" stroke-dasharray="4 14" stroke-linecap="round"/><path d="M${X(b)} ${y(x)}H${W}" stroke="${c}" stroke-width="5"/><circle cx="${X(a)}" cy="${y(e)}" r="13" fill="#fff" stroke="#07080a" stroke-width="6"/><circle cx="${X(b)}" cy="${y(x)}" r="17" fill="${c}" stroke="#07080a" stroke-width="7"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`;
}
export async function story(t: PostTrade, bars: Bar[], all: PostTrade[], startUsd: number, balanceUsd: number): Promise<ArrayBuffer> {
  const p = Number(t.pnl), win = p >= 0, c = win ? UP : DN, done = all.filter((x) => x.closed_at), won = done.filter((x) => Number(x.pnl) > 0).length, pct = (x: number) => `${x < 0 ? "−" : "+"}${Math.abs(x).toFixed(2)}%`, big = `${win ? "+" : "−"}$${Math.abs(Math.round(p)).toLocaleString("en-US")}`, size = big.length <= 6 ? 268 : big.length === 7 ? 236 : 204;
  const day = new Date(t.closed_at!).toLocaleDateString("en-GB", { timeZone: "Europe/Vienna", day: "numeric", month: "long" });
  const col = (k: string, v: string) => <div style={{ display: "flex", flexDirection: "column" }}><span style={{ fontSize: 30, color: "#8f979b" }}>{k}</span><span style={{ fontSize: 54, letterSpacing: -1.5, marginTop: 6 }}>{v}</span></div>;
  return new ImageResponse(<div style={{ width: W, height: H, display: "flex", position: "relative", background: "#07080a", color: "#f3f5f4", fontFamily: "Geist" }}>
    <img src={uri(scene(t, bars, c))} width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }} />
    <div style={{ position: "absolute", left: 72, right: 72, top: 264, display: "flex", justifyContent: "space-between", alignItems: "center" }}><div style={{ display: "flex", alignItems: "center", fontSize: 40, letterSpacing: -0.5 }}><img src={uri(MARK)} width={54} height={70} style={{ marginRight: 20 }} />HRVT Trading</div><span style={{ fontSize: 34, color: "#8f979b" }}>{day}</span></div>
    <div style={{ position: "absolute", left: 72, top: 446, display: "flex", alignItems: "center", fontSize: 76, letterSpacing: -2.5, lineHeight: 1 }}><span>{CODE[t.symbol] ?? t.symbol}</span><span style={{ marginLeft: 26, color: "#a4acae" }}>{t.side === "buy" ? "long" : "short"}</span></div>
    <div style={{ position: "absolute", left: 60, top: 548, display: "flex", fontSize: size, letterSpacing: -size * 0.055, lineHeight: 1, color: c }}>{big}</div>
    <div style={{ position: "absolute", left: 72, top: 836, display: "flex", fontSize: 38, color: "#c6cdce" }}>{`${pct((p / startUsd) * 100)} of the account in ${held(t.opened_at, t.closed_at!)}`}</div>
    <div style={{ position: "absolute", left: 72, right: 72, top: 1376, display: "flex", justifyContent: "space-between" }}>{col("Entry", fpx(t.symbol, Number(t.entry)))}{col("Exit", fpx(t.symbol, Number(t.exit)))}{col("Won / lost so far", `${won} / ${done.length - won}`)}</div>
    <div style={{ position: "absolute", left: 72, right: 72, top: 1540, paddingTop: 30, borderTop: "2px solid rgba(255,255,255,.14)", display: "flex", justifyContent: "space-between", fontSize: 32, color: "#a4acae" }}><span>AI trader, paper account</span><span>{`All trades: ${pct((balanceUsd / startUsd - 1) * 100)}`}</span></div>
  </div>, { width: W, height: H, fonts: [{ name: "Geist", data: Buffer.from(GEIST, "base64"), weight: 600 }] }).arrayBuffer();
}
