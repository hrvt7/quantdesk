"use client";
import { useState } from "react";
import type { Cell } from "@/lib/naplo";
import { dayOf, unit } from "@/lib/naplo";

const e = (x: number) => `${x < 0 ? "−" : x > 0 ? "+" : ""}${Math.abs(Math.round(x)).toLocaleString("hu-HU")} ${unit.s}`;
const path = (v: number[], w: number, h: number, pad = 2, lo = Math.min(...v), hi = Math.max(...v)) => v.map((y, i) => `${i ? "L" : "M"}${((i / Math.max(1, v.length - 1)) * w).toFixed(1)} ${(h - pad - ((y - lo) / (hi - lo || 1)) * (h - 2 * pad)).toFixed(1)}`).join("");

export function Spark({ v, up, label }: { v: number[]; up: boolean; label: string }) {
  const d = path(v, 200, 48);
  return <svg className={`sp ${up ? "up" : "dn"}`} viewBox="0 0 200 48" preserveAspectRatio="none" role="img" aria-label={label}><path className="ar" d={`${d}L200 48L0 48Z`} /><path className="st" d={d} vectorEffect="non-scaling-stroke" /></svg>;
}
export function Ring({ v, label, gold }: { v: number; label: string; gold?: boolean }) {
  const c = 2 * Math.PI * 26, x = Math.max(0, Math.min(1, v));
  return <svg className={`ri ${gold ? "gold" : ""}`} viewBox="0 0 64 64" width="64" height="64" role="img" aria-label={`${Math.round(x * 100)}% ${label}`}><circle cx="32" cy="32" r="26" /><circle className="v" cx="32" cy="32" r="26" strokeDasharray={`${c * x} ${c}`} transform="rotate(-90 32 32)" /></svg>;
}
/** A dial of fine ticks; the value sits in the middle as text. */
export function Ticks({ v, label, tone = "gold", children }: { v: number; label: string; tone?: "gold" | "up" | "dn"; children: React.ReactNode }) {
  const n = 48, on = Math.round(Math.max(0, Math.min(1, v)) * n);
  return <div className={`tk ${tone}`}><svg viewBox="0 0 200 200" role="img" aria-label={label}>{Array.from({ length: n }, (_, i) => <line key={i} className={i < on ? "on" : ""} x1="100" x2="100" y1="8" y2="26" transform={`rotate(${(i * 360) / n} 100 100)`} />)}</svg><div>{children}</div></div>;
}
/** A limit as short bars: how much of it is used. */
export function Used({ k, n, of, text }: { k: string; n: number; of: number; text: string }) {
  const full = n >= of; return <div className={`us ${full ? "full" : ""}`}><dt>{k}</dt><dd>{text}</dd><span aria-hidden="true">{Array.from({ length: Math.min(of, 12) }, (_, i) => <i key={i} className={i < n ? "on" : ""} />)}</span></div>;
}
export function Gauge({ v, label, tone }: { v: number; label: string; tone: string }) {
  const x = Math.max(0, Math.min(1, v)), a = Math.PI * (1 - x), len = Math.PI * 48;
  return <svg className={`ga ${tone}`} viewBox="0 0 120 72" role="img" aria-label={label}><path d="M12 62A48 48 0 0 1 108 62" /><path className="v" d="M12 62A48 48 0 0 1 108 62" strokeDasharray={`${len * x} ${len}`} /><line x1="60" y1="62" x2={(60 + 38 * Math.cos(a)).toFixed(1)} y2={(62 - 38 * Math.sin(a)).toFixed(1)} /><circle cx="60" cy="62" r="4.5" /></svg>;
}
export function Curve({ v }: { v: { t: string; v: number }[] }) {
  const [at, setAt] = useState<number | null>(null);
  if (v.length < 2) return <p className="few">Két lezárt kötés után rajzolom ki.</p>;
  const y = [0, ...v.map((p) => p.v)], lo = Math.min(...y), hi = Math.max(...y), W = 600, H = 190, zero = H - 8 - ((0 - lo) / (hi - lo || 1)) * (H - 16), i = at ?? v.length - 1, px = (k: number) => ((k + 1) / v.length) * W, py = (q: number) => H - 8 - ((q - lo) / (hi - lo || 1)) * (H - 16);
  return <div className="cv"><p><b className={v[i].v >= 0 ? "up" : "dn"}>{e(v[i].v)}</b> <small>{new Date(v[i].t).toLocaleDateString("hu-HU", { month: "short", day: "numeric" })}, {i + 1}. kötés</small></p>
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Az eredmény alakulása, most ${e(v[v.length - 1].v)}`} onPointerMove={(ev) => { const r = ev.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(v.length - 1, Math.round(((ev.clientX - r.left) / r.width) * v.length) - 1))); }} onPointerLeave={() => setAt(null)}>
      <line className="ze" x1="0" x2={W} y1={zero} y2={zero} vectorEffect="non-scaling-stroke" /><path className="ar" d={`${path(y, W, H, 8, lo, hi)}L${W} ${zero}L0 ${zero}Z`} /><path className="st" d={path(y, W, H, 8, lo, hi)} vectorEffect="non-scaling-stroke" />{at != null && <line className="cu" x1={px(i)} x2={px(i)} y1={0} y2={H} vectorEffect="non-scaling-stroke" />}
    </svg>{at != null && <i className="dot" style={{ left: `${(px(i) / W) * 100}%`, top: `calc(28px + ${(py(v[i].v) / H) * 190}px)` }} />}<div className="ax"><span>{e(hi)} a csúcs</span><span>{e(lo)} a mélypont</span></div></div>;
}
export function Bars({ v }: { v: Cell[] }) {
  const m = Math.max(1, ...v.map((x) => Math.abs(x.net)));
  return <div className="ba" role="list">{v.map((x) => <div key={x.k} role="listitem" aria-label={`${x.k}: ${e(x.net)}, ${x.n} kötés`} title={`${x.n} kötés`}><div className="u">{x.net > 0 && <><em>{e(x.net)}</em><i style={{ height: `${(x.net / m) * 100}%` }} /></>}</div><div className="d">{x.net < 0 && <><i style={{ height: `${(-x.net / m) * 100}%` }} /><em>{e(x.net)}</em></>}</div><span>{x.k}</span></div>)}</div>;
}
export function Flow({ rows }: { rows: { k: string; v: number | null }[] }) {
  const m = Math.max(0.2, ...rows.map((r) => Math.abs(r.v ?? 0)));
  return <ul className="fw">{rows.map((r) => r.v == null ? <li key={r.k}><span>{r.k}</span><div /><em>zárva</em></li> : <li key={r.k}><span>{r.k}</span><div><i className={r.v >= 0 ? "up" : "dn"} style={r.v >= 0 ? { left: "50%", width: `${(r.v / m) * 50}%` } : { right: "50%", width: `${(-r.v / m) * 50}%` }} /></div><em className={r.v >= 0 ? "up" : "dn"}>{r.v < 0 ? "−" : "+"}{Math.abs(r.v).toLocaleString("hu-HU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</em></li>)}</ul>;
}
export function Heat({ m, now }: { m: Map<string, Cell>; now: number }) {
  const today = dayOf(new Date(now).toISOString()), end = new Date(`${today}T12:00:00Z`), wd = (end.getUTCDay() + 6) % 7, top = Math.max(1, ...[...m.values()].map((x) => Math.abs(x.net)));
  const cells = Array.from({ length: 91 }, (_, i) => { const d = new Date(end); d.setUTCDate(end.getUTCDate() - wd - 84 + i); const k = d.toISOString().slice(0, 10); return { k, c: m.get(k), fut: k > today }; });
  return <div className="ht"><div className="hl"><span>H</span><span>Sze</span><span>P</span><span>V</span></div><div className="hg">{cells.map(({ k, c, fut }) => <i key={k} className={fut ? "f" : c ? (c.net >= 0 ? "up" : "dn") : ""} style={c ? { opacity: 0.4 + 0.6 * Math.min(1, Math.abs(c.net) / top) } : undefined} title={`${k}${c ? `: ${e(c.net)}, ${c.n} kötés` : ""}`} />)}</div></div>;
}
export function Radar({ v }: { v: [string, number | null][] }) {
  const R = 74, p = (i: number, r: number) => { const a = (i / v.length) * 2 * Math.PI - Math.PI / 2; return [140 + Math.cos(a) * r, 102 + Math.sin(a) * r]; }, poly = (f: (i: number) => number) => v.map((_, i) => p(i, f(i)).map((x) => x.toFixed(1)).join(",")).join(" ");
  return <svg className="ra" viewBox="-58 0 396 208" role="img" aria-label={v.map(([k, x]) => `${k}: ${x == null ? "nincs adat" : `${Math.round(x * 100)}%`}`).join(", ")}>{[1, 0.66, 0.33].map((s) => <polygon key={s} points={poly(() => R * s)} />)}<polygon className="v" points={poly((i) => R * Math.max(0.03, v[i][1] ?? 0))} />{v.map(([k, x], i) => { const [a, b] = p(i, R + 15); return <text key={k} x={a} y={b + 3} textAnchor={a < 130 ? "end" : a > 150 ? "start" : "middle"}>{k}<tspan> {x == null ? "–" : `${Math.round(x * 100)}%`}</tspan></text>; })}</svg>;
}
