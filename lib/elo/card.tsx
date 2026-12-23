// The picture of a channel post: the chart of the trade with entry, stop and target, drawn on the server.
import * as React from "react";
import { ImageResponse } from "next/og";
import type { Bar } from "../market";
import { CODE, fpx } from "./en";
import { GEIST } from "./geist";
import type { PostTrade } from "./post";
const W = 1200, H = 750, L = 48, R = 962, T = 168, B = 690, UP = "#2fbfae", DN = "#ff6b6b", GOLD = "#f2c069";
/** The chart itself as SVG shapes; `y` places the labels beside it. */
export function chart(t: PostTrade, bars: Bar[]) {
  const e = Number(t.entry), s = Number(t.init_stop ?? t.stop), g = Number(t.target), x0 = bars.length, slots = x0 + (t.closed_at ? 6 : 16), w = (R - L) / slots;
  const hi = Math.max(e, s, g, ...bars.map((b) => b.high)), lo = Math.min(e, s, g, ...bars.map((b) => b.low)), pad = (hi - lo) * 0.06, y = (p: number) => T + ((hi + pad - p) / (hi - lo + 2 * pad)) * (B - T), x = (i: number) => L + i * w;
  const o = Date.parse(t.opened_at) / 1000, at = bars.findIndex((b, i) => o >= b.time && (i === bars.length - 1 || o < bars[i + 1].time)), from = x(Math.max(0, at < 0 ? x0 - 1 : at)), r = (a: number, b: number, c: string) => `<rect x="${from}" y="${Math.min(y(a), y(b))}" width="${R - from}" height="${Math.max(1, Math.abs(y(a) - y(b)))}" fill="${c}" fill-opacity=".13"/>`, line = (p: number, c: string, d = "") => `<path d="M${from} ${y(p)}H${R}" stroke="${c}" stroke-width="2.5"${d && ` stroke-dasharray="${d}"`}/>`;
  let q = ""; for (let i = 0; i <= 5; i++) q += `<path d="M${L} ${T + ((B - T) * i) / 5}H${R}" stroke="#fff" stroke-opacity=".05"/>`;
  q += r(e, s, DN) + r(e, g, UP);
  bars.forEach((b, i) => { const c = b.close >= b.open ? UP : DN, m = x(i) + w / 2, a = y(Math.max(b.open, b.close)), z = y(Math.min(b.open, b.close)); q += `<path d="M${m} ${y(b.high)}V${y(b.low)}" stroke="${c}" stroke-width="${Math.max(1.4, w * 0.13)}"/><rect x="${m - w * 0.34}" y="${a}" width="${w * 0.68}" height="${Math.max(1.6, z - a)}" rx="1" fill="${c}"/>`; });
  q += line(s, DN) + line(g, UP) + line(e, "#fff", "7 6") + `<circle cx="${from + w / 2}" cy="${y(e)}" r="8" fill="#fff" stroke="#08090b" stroke-width="3"/>`;
  if (t.closed_at && t.exit != null) q += `<circle cx="${x(x0) - w / 2}" cy="${y(Number(t.exit))}" r="10" fill="${GOLD}" stroke="#08090b" stroke-width="3"/>`;
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${q}</svg>`, y };
}
const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="230 150 540 700"><g fill="#F6F4EE"><rect x="315" y="268" width="30" height="560" rx="15"/><rect x="252" y="352" width="156" height="392" rx="16"/></g><g fill="#F2B95A"><rect x="655" y="172" width="30" height="560" rx="15"/><rect x="592" y="256" width="156" height="392" rx="16"/><rect x="406" y="452" width="190" height="96"/></g></svg>`;
const uri = (s: string) => `data:image/svg+xml;base64,${Buffer.from(s).toString("base64")}`;
export async function card(t: PostTrade, bars: Bar[]): Promise<ArrayBuffer> {
  const c = chart(t, bars), long = t.side === "buy", p = Number(t.pnl), done = !!t.closed_at, e = Number(t.entry), s = Number(t.init_stop ?? t.stop), g = Number(t.target);
  // labels never sit on top of each other, however close the levels are
  const tags = [{ n: "STOP", v: s, c: DN, f: "#1a0505" }, { n: "TARGET", v: g, c: UP, f: "#03211d" }, ...(done && t.exit != null && ![s, g].some((l) => Math.abs(c.y(l) - c.y(Number(t.exit))) < 12) ? [{ n: "EXIT", v: Number(t.exit), c: GOLD, f: "#231500" }] : []), { n: "ENTRY", v: e, c: "#f3f5f4", f: "#08090b" }].map((l) => ({ ...l, y: c.y(l.v) - 27 })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < tags.length; i++) tags[i].y = Math.max(tags[i].y, tags[i - 1].y + 60);
  const over = tags[tags.length - 1].y - (H - 66); if (over > 0) for (let i = tags.length - 1; i >= 0; i--) tags[i].y = Math.min(tags[i].y, i === tags.length - 1 ? H - 66 : tags[i + 1].y - 60);
  const res = new ImageResponse(<div style={{ width: W, height: H, display: "flex", position: "relative", background: "linear-gradient(160deg,#15171b,#060708 60%)", color: "#f3f5f4", fontFamily: "Geist" }}>
    <img src={uri(c.svg)} width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }} />
    <div style={{ position: "absolute", left: L, top: 42, display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", fontSize: 58, letterSpacing: -2, lineHeight: 1 }}><span>{CODE[t.symbol] ?? t.symbol}</span><span style={{ marginLeft: 22, padding: "9px 20px 11px", borderRadius: 14, fontSize: 36, letterSpacing: 0, background: long ? UP : DN, color: "#08090b" }}>{long ? "LONG" : "SHORT"}</span></div>
      <div style={{ display: "flex", marginTop: 16, fontSize: 25, color: "#a4acae" }}>{`${t.timeframe} chart  ·  paper account`}</div>
    </div>
    <div style={{ position: "absolute", right: 48, top: 40, display: "flex", alignItems: "center" }}>
      {done ? <span style={{ fontSize: 76, letterSpacing: -3, color: p >= 0 ? UP : DN, lineHeight: 1, marginRight: 30 }}>{`${p < 0 ? "−" : "+"}$${Math.abs(Math.round(p)).toLocaleString("en-US")}`}</span> : null}
      <img src={uri(MARK)} width={62} height={80} />
    </div>
    {tags.map((l) => <div key={l.n} style={{ position: "absolute", left: R + 6, top: l.y, width: W - R - 30, height: 54, borderRadius: 10, background: l.c, color: l.f, display: "flex", flexDirection: "column", justifyContent: "center", paddingLeft: 14 }}><span style={{ fontSize: 14, lineHeight: 1, opacity: 0.75 }}>{l.n}</span><span style={{ fontSize: 27, lineHeight: 1.05, letterSpacing: -0.5 }}>{fpx(t.symbol, l.v)}</span></div>)}
  </div>, { width: W, height: H, fonts: [{ name: "Geist", data: Buffer.from(GEIST, "base64"), weight: 600 }] });
  return res.arrayBuffer();
}
