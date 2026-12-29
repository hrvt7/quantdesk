// A live reading of one market out of numbers alone: who hits the market, open interest, the order book, the shape of the last hours.
// No AI and no forecast: every sentence has a number behind it (Dec 29, Ádám: "ilyen elemzések kellenek nekem az oldalra minden piacról frissen").
// Prices in a sentence are placeholders ({0}, {1}…), so the journal can print them at the trader's own broker price.
import type { Bar } from "./market";

export type Side = -1 | 0 | 1;
export type Row = { id: string; side: Side; w: number; t: string; p?: number[] };
export type Level = { p: number; side: 1 | -1; what: string };   // 1: above the price
export type Mark = { p: number; n: number };
export type Note = { k: string; at: number; px: number; lean: Side; score: number; up: Row[]; dn: Row[]; obs: Row[]; ceil: Mark | null; floor: Mark | null; levels: Level[]; flow: boolean; thin: boolean; shut: boolean };
export type Flow = { t: number; buy: number; sell: number };   // closed five-minute buckets of taker volume, t in seconds
export type Book = { bids: [number, number][]; asks: [number, number][] };
export type Rel = { key: string; up: string; dn: string; ch: number; z: number; of?: string };   // a related market, already turned so that a rise helps this one
export type Input = { k: string; now: number; bars: Bar[]; flow?: Flow[]; oi?: { t: number; v: number }[]; book?: Book; crowd?: { all: number; top: number }; liq?: { t: number; long: boolean; usd: number }[]; rel?: Rel[]; shift?: number; shut?: boolean };

export const RULE = { pivot: 4, look: 72, near: 0.3, away: 0.1, flow: 1.3, absorb: 2, floor: 0.5, oi: 0.3, book: 1.5, band: 0.0015, wall: 0.006, rel: 1.5, lean: 1.5, burst: 3 } as const;
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0), med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
export const hu = (x: number, d = 1) => x.toFixed(d).replace(".", ",").replace("-", "−"), pct = (x: number, d = 2) => `${x > 0 ? "+" : ""}${hu(x, d)}%`;
const hm = (t: number) => new Date(t * 1000).toLocaleTimeString("hu-HU", { timeZone: "Europe/Budapest", hour: "2-digit", minute: "2-digit" });
/** Three five-minute candles make a quarter-hour one; only whole groups count. */
export function quarters(b: Bar[]): Bar[] {
  const out: (Bar & { n: number })[] = [];
  for (const x of b) { const t = Math.floor(x.time / 900) * 900, l = out[out.length - 1]; if (l && l.time === t) { l.high = Math.max(l.high, x.high); l.low = Math.min(l.low, x.low); l.close = x.close; l.volume += x.volume; l.n++; } else out.push({ ...x, time: t, n: 1 }); }
  return out.filter((x) => x.n === 3).map((x) => ({ time: x.time, open: x.open, high: x.high, low: x.low, close: x.close, volume: x.volume }));
}
/** The usual size of a quarter-hour candle: every distance below is measured in it. */
export function unitOf(q: Bar[]): number { const l = q.slice(-15), tr = l.slice(1).map((x, i) => Math.max(x.high - x.low, Math.abs(x.high - l[i].close), Math.abs(x.low - l[i].close))); return tr.length ? sum(tr) / tr.length : 0; }
/** Turning points: a high (low) no candle beats within `n` candles on either side. */
export function swings(b: Bar[], n: number = RULE.pivot): { hi: { t: number; p: number }[]; lo: { t: number; p: number }[] } {
  const hi: { t: number; p: number }[] = [], lo: { t: number; p: number }[] = [];
  for (let i = n; i < b.length - n; i++) {
    let h = true, l = true;
    for (let j = 1; j <= n; j++) { if (b[i - j].high >= b[i].high || b[i + j].high > b[i].high) h = false; if (b[i - j].low <= b[i].low || b[i + j].low < b[i].low) l = false; }
    if (h) hi.push({ t: b[i].time, p: b[i].high }); if (l) lo.push({ t: b[i].time, p: b[i].low });
  }
  return { hi, lo };
}
/** The nearest group of turning points beyond the price: its far edge is the level, n is how many times the price turned there. */
const cluster = (pts: number[], px: number, u: number, side: 1 | -1): Mark | null => {
  const c = pts.filter((p) => side * (p - px) > RULE.away * u).sort((a, z) => side * (a - z)); if (!c.length) return null;
  const g = c.filter((p) => side * (p - c[0]) <= RULE.near * u); return { p: side > 0 ? Math.max(...g) : Math.min(...g), n: g.length };
};
const nice = (x: number) => { const e = 10 ** Math.floor(Math.log10(x)), m = x / e; return (m >= 5 ? 5 : m >= 2 ? 2 : 1) * e; };
/** The biggest resting order on one side of the book, when it clearly stands out of its neighbours. */
function wall(side: [number, number][], mid: number, dir: 1 | -1): number | null {
  const step = nice(mid * 0.0003), sums = new Map<number, number>();
  for (const [p, s] of side) { const d = dir * (p - mid) / mid; if (d < 0.0003 || d > RULE.wall) continue; const k = Math.round(p / step) * step; sums.set(k, (sums.get(k) ?? 0) + s); }
  if (sums.size < 8) return null; const top = [...sums].sort((a, z) => z[1] - a[1])[0]; return top[1] >= 3 * med([...sums.values()]) ? top[0] : null;
}
const empty = (x: Input, shut: boolean): Note => ({ k: x.k, at: x.now, px: (x.bars[x.bars.length - 1]?.close ?? 0) + (x.shift ?? 0), lean: 0, score: 0, up: [], dn: [], obs: [], ceil: null, floor: null, levels: [], flow: !!x.flow, thin: false, shut });

export function analyse(x: Input): Note {
  const done = x.bars.filter((b) => b.time + 300 <= x.now / 1000), q = quarters(done), u = unitOf(q), last = x.bars[x.bars.length - 1];
  if (x.shut || done.length < 90 || !(u > 0) || x.now / 1000 - done[done.length - 1].time > 1500) return empty(x, !!x.shut || done.length >= 90);
  const px = last.close, rows: Row[] = [], levels: Level[] = [], at = (t: number) => done.find((b) => b.time === t), end = done[done.length - 1];
  const add = (id: string, side: Side, w: number, t: string, p?: number[]) => rows.push({ id, side, w, t, ...(p ? { p } : {}) });

  // the shape of the last six hours
  const win = done.slice(-RULE.look), sw = swings(win), ceil = cluster(sw.hi.map((s) => s.p), px, u, 1), floor = cluster(sw.lo.map((s) => s.p), px, u, -1);
  const h3 = sw.hi.slice(-3), l3 = sw.lo.slice(-3), falls = (a: { p: number }[]) => a.every((s, i) => !i || s.p < a[i - 1].p - RULE.away * u), rises = (a: { p: number }[]) => a.every((s, i) => !i || s.p > a[i - 1].p + RULE.away * u);
  if (h3.length === 3 && falls(h3)) add("lower", -1, 1, "Süllyedő csúcsok: {0}, {1}, {2}. Minden visszapattanás lejjebb fordult.", h3.map((s) => s.p));
  else if (l3.length === 3 && rises(l3)) add("higher", 1, 1, "Emelkedő aljak: {0}, {1}, {2}. Minden visszaesést feljebb vettek meg.", l3.map((s) => s.p));
  for (let i = done.length - 1; i >= Math.max(done.length - 18, 36); i--) {   // a break of the six-hour edge that did not hold
    const before = done.slice(Math.max(0, i - RULE.look), i), top = Math.max(...before.map((b) => b.high)), bot = Math.min(...before.map((b) => b.low)), after = done.slice(i, i + 4), since = done.slice(i);
    if (done[i].high > top + 0.05 * u && after.some((b) => b.close < top) && px < top && !since.slice(4).some((b) => b.close > top)) { add("fake", -1, 1, `Hamis kitörés ${hm(done[i].time)}-kor: {0} fölé ugrott, de nem maradt fölötte.`, [top]); break; }
    if (done[i].low < bot - 0.05 * u && after.some((b) => b.close > bot) && px > bot && !since.slice(4).some((b) => b.close < bot)) { add("fake", 1, 1, `Alászúrás ${hm(done[i].time)}-kor: {0} alá ment, de visszajött fölé.`, [bot]); break; }
  }
  if (!rows.some((r) => r.id === "fake") && done.length > RULE.look) {   // a close beyond the six-hour edge that still stands
    const before = done.slice(-RULE.look - 3, -3), top = Math.max(...before.map((b) => b.high)), bot = Math.min(...before.map((b) => b.low)), l3c = done.slice(-3).map((b) => b.close);
    if (px > top && l3c.some((c) => c > top)) add("break", 1, 1, "Kitört a hatórás csúcs fölé: {0} fölött zárt, és fölötte van.", [top]); else if (px < bot && l3c.some((c) => c < bot)) add("break", -1, 1, "Áttörte a hatórás aljat: {0} alatt zárt, és alatta van.", [bot]);
  }
  if (q.length >= 96) { const c = q.map((b) => b.close), a5 = sum(c.slice(-20)) / 20, a24 = sum(c.slice(-96)) / 96; if (px > Math.max(a5, a24)) add("avg", 1, 1, "Az ár az ötórás ({0}) és az egynapos átlaga ({1}) fölött van.", [a5, a24]); else if (px < Math.min(a5, a24)) add("avg", -1, 1, "Az ár az ötórás ({0}) és az egynapos átlaga ({1}) alatt van.", [a5, a24]); }

  // who hits the market
  const fl = (x.flow ?? []).filter((f) => f.t + 300 <= x.now / 1000 && at(f.t)).sort((a, z) => a.t - z.t); let thin = false;
  const part = (n: number) => { const s = fl.slice(-n), b = sum(s.map((f) => f.buy)), se = sum(s.map((f) => f.sell)), o = at(s[0].t)!.open; return { b, s: se, ch: end.close - o, fresh: end.time - s[s.length - 1].t <= 300 }; };
  if (fl.length >= 24) {
    const all = fl.map((f) => f.buy + f.sell), roll = all.slice(3).map((_, i) => sum(all.slice(i, i + 4))), h = part(12), m = part(4); thin = m.b + m.s < RULE.floor * med(roll);
    if (h.fresh && h.b > 0 && h.s > 0) {
      if (h.b / h.s >= RULE.flow && h.ch > 0) add("flow", 1, 1, `A vevők vannak túlsúlyban: az utolsó órában ${hu(h.b / h.s)} vétel jutott 1 eladásra, és az ár megy velük.`);
      else if (h.s / h.b >= RULE.flow && h.ch < 0) add("flow", -1, 1, `Az eladók vannak túlsúlyban: az utolsó órában ${hu(h.s / h.b)} eladás jutott 1 vételre, és az ár megy velük.`);
    }
    if (m.fresh && !thin && m.b > 0 && m.s > 0) {
      if (m.b / m.s >= RULE.absorb && m.ch < 0) add("absorb", -1, 1, `Elnyelt vevők: 20 perc alatt ${hu(m.b / m.s)} vétel jutott 1 eladásra, az ár mégis lejjebb ment. Valaki eladja nekik.`);
      else if (m.s / m.b >= RULE.absorb && m.ch > 0) add("absorb", 1, 1, `Elnyelt eladók: 20 perc alatt ${hu(m.s / m.b)} eladás jutott 1 vételre, az ár mégis feljebb ment. Valaki megveszi tőlük.`);
    }
  }
  const oi = (x.oi ?? []).filter((o) => o.v > 0).sort((a, z) => a.t - z.t), hour = done.slice(-12);
  if (oi.length >= 13 && x.now / 1000 - oi[oi.length - 1].t < 900) {
    const d = (oi[oi.length - 1].v / oi[oi.length - 13].v - 1) * 100, ch = end.close - hour[0].open, mv = Math.abs(ch) >= 0.25 * u ? Math.sign(ch) : 0, w = `a nyitott kötések száma egy óra alatt ${pct(d, 1)}`;
    if (Math.abs(d) >= RULE.oi && mv) {
      if (d > 0) add("oi", mv as Side, 1, mv > 0 ? `Friss pénz jön a vevőkkel: az ár emelkedik, ${w}.` : `Friss eladók lépnek be: az ár esik, ${w}.`);
      else add("oi", 0, 0, mv > 0 ? `Az emelkedést inkább zárások viszik, nem friss vevők: ${w}.` : `Az esésnél inkább a vevők zárnak, friss eladó kevés: ${w}.`);
    }
  }
  if (x.book?.bids.length && x.book.asks.length) {
    const mid = (x.book.bids[0][0] + x.book.asks[0][0]) / 2, band = mid * RULE.band, b = sum(x.book.bids.filter(([p]) => p >= mid - band).map(([, s]) => s)), a = sum(x.book.asks.filter(([p]) => p <= mid + band).map(([, s]) => s));
    if (a > 0 && b / a >= RULE.book) add("book", 1, 0.5, `Az ár közelében ${hu(b / a)} vételi ajánlat jut 1 eladásira (ajánlati könyv).`); else if (b > 0 && a / b >= RULE.book) add("book", -1, 0.5, `Az ár közelében ${hu(a / b)} eladási ajánlat jut 1 vételire (ajánlati könyv).`);
    const wa = wall(x.book.asks, mid, 1), wb = wall(x.book.bids, mid, -1); if (wa) levels.push({ p: wa, side: 1, what: "nagy eladási ajánlat" }); if (wb) levels.push({ p: wb, side: -1, what: "nagy vételi ajánlat" });
  }
  for (const r of x.rel ?? []) if (Math.abs(r.z) >= RULE.rel) add(`rel:${r.key}`, Math.sign(r.ch) as Side, 0.5, `${r.ch > 0 ? r.up : r.dn} (${r.of ? `${r.of} ` : ""}fél óra alatt ${pct(r.ch)}).`);

  // worth knowing, takes no side
  if (x.crowd && x.crowd.all > 0 && (x.crowd.all >= 2 || x.crowd.all <= 0.5)) add("crowd", 0, 0, `${x.crowd.all >= 2 ? `A kis számlák vételben ülnek: ${hu(x.crowd.all)} vevő számla jut 1 eladóra` : `A kis számlák eladásban ülnek: ${hu(1 / x.crowd.all)} eladó számla jut 1 vevőre`}. A legnagyobbaknál ${hu(x.crowd.top, 2)} vétel jut 1 eladásra.`);
  const lq = (x.liq ?? []).filter((l) => x.now / 1000 - l.t <= 1800);
  if (lq.length >= 5) { const lg = sum(lq.filter((l) => l.long).map((l) => l.usd)) / (sum(lq.map((l) => l.usd)) || 1); add("liq", 0, 0, `Kényszerzárások az utolsó fél órában: ${lq.length} darab, ${lg > 0.95 ? "mind vétel" : lg > 0.6 ? "többnyire vétel" : lg < 0.05 ? "mind eladás" : lg < 0.4 ? "többnyire eladás" : "vegyesen"}.`); }
  { const v = done.map((b) => b.volume), roll = v.slice(2).map((_, i) => sum(v.slice(i, i + 3))), base = med(roll), now3 = sum(v.slice(-3)); if (base > 0 && now3 / base >= RULE.burst) add("burst", 0, 0, `Élénk a piac: a negyedórás forgalom a szokásos ${Math.round((now3 / base) * 100)}%-a.`); }

  for (const [k, s] of [[ceil, 1], [floor, -1]] as [Mark | null, 1 | -1][]) {   // a resting order right at a turning point is one level, not two
    if (!k) continue; const what = k.n > 1 ? `${k.n} visszafordulás hat órán belül` : s > 0 ? "az utolsó csúcs" : "az utolsó alj", w = levels.findIndex((l) => l.side === s && Math.abs(l.p - k.p) <= RULE.away * u);
    if (w >= 0) levels[w] = { p: k.p, side: s, what: `${what}, ${levels[w].what}` }; else levels.push({ p: k.p, side: s, what });
  }
  const sh = x.shift ?? 0, mv = (r: Row): Row => (r.p ? { ...r, p: r.p.map((p) => p + sh) } : r), by = (s: Side) => rows.filter((r) => r.side === s).sort((a, z) => z.w - a.w).map(mv);
  const score = sum(rows.map((r) => r.side * r.w)), lean: Side = score >= RULE.lean ? 1 : score <= -RULE.lean ? -1 : 0, m = (k: Mark | null) => (k ? { p: k.p + sh, n: k.n } : null);
  return { k: x.k, at: x.now, px: px + sh, lean, score, up: by(1), dn: by(-1), obs: by(0), ceil: m(ceil), floor: m(floor), levels: levels.map((l) => ({ ...l, p: l.p + sh })).sort((a, z) => z.p - a.p), flow: !!x.flow, thin, shut: false };
}

export const LEAN: Record<string, string> = { "1": "Felfelé hajlik", "0": "Vegyes kép", "-1": "Lefelé hajlik" };
/** What would confirm the picture and what would break it. */
export function confirm(n: Note): { t: string; p: number[] } {
  const c = n.ceil?.p, f = n.floor?.p;
  if (n.lean > 0) return c != null && f != null ? { t: "Megerősítené: negyedórás zárás {0} fölött. Elromlik {1} alatt.", p: [c, f] } : c != null ? { t: "Megerősítené: negyedórás zárás {0} fölött.", p: [c] } : f != null ? { t: "Fölötte hat órán belül nincs csúcs. Elromlik {0} alatt.", p: [f] } : { t: "", p: [] };
  if (n.lean < 0) return c != null && f != null ? { t: "Megerősítené: negyedórás zárás {0} alatt. Elromlik {1} fölött.", p: [f, c] } : f != null ? { t: "Megerősítené: negyedórás zárás {0} alatt.", p: [f] } : c != null ? { t: "Alatta hat órán belül nincs alj. Elromlik {0} fölött.", p: [c] } : { t: "", p: [] };
  return c != null && f != null ? { t: "Fölfelé {0} fölötti, lefelé {1} alatti negyedórás zárás döntene.", p: [c, f] } : c != null ? { t: "Fölfelé {0} fölötti negyedórás zárás döntene. Alatta hat órán belül nincs alj.", p: [c] } : f != null ? { t: "Lefelé {0} alatti negyedórás zárás döntene. Fölötte hat órán belül nincs csúcs.", p: [f] } : { t: "", p: [] };
}
export const fill = (t: string, p: number[] | undefined, f: (x: number) => string) => t.replace(/\{(\d)\}/g, (_, i) => (p?.[+i] != null ? f(p[+i]) : "–"));
/** What the self-check counts: every signal that takes a side, and the lean itself. */
export const events = (n: Note): { key: string; side: Side }[] => [...[...n.up, ...n.dn].map((r) => ({ key: r.id, side: r.side })), ...(n.lean ? [{ key: "lean", side: n.lean }] : [])];
export const NAMES: Record<string, [up: string, dn: string]> = { lean: ["felfelé fordult a kép", "lefelé fordult a kép"], absorb: ["elnyelt eladók", "elnyelt vevők"], fake: ["alászúrás, visszajött", "hamis kitörés"], flow: ["vevői túlsúly", "eladói túlsúly"], oi: ["friss vevők", "friss eladók"], lower: ["", "süllyedő csúcsok"], higher: ["emelkedő aljak", ""], avg: ["az átlagok fölé ment", "az átlagok alá ment"], break: ["kitört a hatórás csúcs fölé", "áttörte a hatórás aljat"] };

export type Open = { side: "buy" | "sell"; lots: number; in: number; sl?: number; tp?: number };
/** The trader's own open trades on this market against the picture. Trade prices are the broker's, the note's are ours: gap = broker − ours. */
export function position(n: Note, open: Open[], gap: number, f: (broker: number) => string): string[] {
  if (!open.length || n.shut) return []; const buys = open.filter((t) => t.side === "buy").length; if (buys && buys < open.length) return ["Vétel és eladás is nyitva van ezen a piacon, ezért a képet nem vetem össze velük."];
  const s = buys ? 1 : -1, name = s > 0 ? "vétel" : "eladás", out = [n.lean === 0 ? "A kép most vegyes: nem szól sem a kötésed mellett, sem ellene." : n.lean === s ? `A kép most a kötésed irányába mutat (${name}).` : `A kép most a kötésed ellen mutat (${name}).`];
  const bare = open.filter((t) => !t.sl).length, edge = s > 0 ? n.floor : n.ceil, stops = open.filter((t) => t.sl).map((t) => t.sl!);
  if (bare) out.push(`${bare === open.length ? (bare === 1 ? "A kötésen" : `Mind a ${bare} kötésen`) : `${bare} kötésen`} nincs stop.`);
  else if (edge) { const sl = s > 0 ? Math.max(...stops) : Math.min(...stops), e = edge.p + gap, inside = s * (sl - e) > 0, w = s > 0 ? "alj" : "csúcs"; out.push(inside ? `A stopod (${f(sl)}) a legközelebbi ${w} (${f(e)}) ${s > 0 ? "fölött" : "alatt"} van: ha az ár csak visszanéz oda, a stop előbb kivesz.` : `A stopod (${f(sl)}) a legközelebbi ${w} (${f(e)}) ${s > 0 ? "alatt" : "fölött"} van.`); }
  const tps = open.filter((t) => t.tp).map((t) => t.tp!);
  if (tps.length) { const tp = s > 0 ? Math.min(...tps) : Math.max(...tps), way = n.levels.filter((l) => l.side === s && s * (l.p + gap - (n.px + gap)) > 0 && s * (tp - (l.p + gap)) > 0).sort((a, z) => s * (a.p - z.p)); out.push(way.length ? `A célodig (${f(tp)}) ${way.length} szint áll útban: ${way.map((l) => f(l.p + gap)).join(", ")}.` : `A célodig (${f(tp)}) nem látok szintet útban.`); }
  return out;
}
