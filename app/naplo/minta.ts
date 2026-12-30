// Draws one stored example with its rule marked on it (Dec 30, Ádám: "a képek statikusak, hogy lássam a mintát"). Real gold and bitcoin candles; the numbers are the steps written beside the picture.
export type Minta = { s: number; i: number; z: number; en: number; st: number; tg: number; b: number[][]; l: number[][]; c: number[][]; tm: string[]; day: string; w: string; m: [number, number, number, string, string, number][]; q?: number[]; o?: number[][]; rsi?: number[]; ro?: number[]; pole?: number; av?: [string, number[]][]; mc?: [number[], number[]] };
export function draw(o: Minta, W: number, full: boolean): string {
  const low = o.rsi || o.mc, H0 = Math.min(470, Math.max(330, W * 0.62)), RH = low ? 96 : 0, H = H0 + RH, n = o.c.length, big = W > 620, fs = big ? 16 : 14.5, cw = fs * 0.56;
  let hi = Math.max(...o.c.map((x) => x[1])), lo = Math.min(...o.c.map((x) => x[2])); if (full) { hi = Math.max(hi, o.st, o.tg); lo = Math.min(lo, o.st, o.tg); }
  if (o.mc && full) { hi = Math.max(hi, ...o.av![0][1]); lo = Math.min(lo, ...o.av![0][1]); }
  const T = full ? 50 : 22, B = full ? 66 : 42, R = full ? 72 : 14, L = 12, st = (W - L - R) / n, f = (x: number) => x.toFixed(1), X = (i: number) => +f(L + (i + 0.5) * st), Y = (p: number) => +f(T + ((hi - p) / (hi - lo)) * (H0 - T - B)); let s = "";
  const step = (x: number, y: number, no: number, t: string) => `<circle cx="${f(x + 11)}" cy="${f(y)}" r="11" class="mp"/><text class="mn" x="${f(x + 11)}" y="${f(y + 5)}" text-anchor="middle">${no}</text><text class="mh" x="${f(x + 28)}" y="${f(y + 5.5)}" style="font-size:${fs}px">${t}</text>`;
  if (full) {
    const x0 = X(o.i), w = X(o.z) - x0, box = (a: number, b: number, c: string) => `<rect x="${x0}" y="${Math.min(Y(a), Y(b))}" width="${f(w)}" height="${f(Math.abs(Y(a) - Y(b)))}" class="${c}" opacity=".16"/>`; s += box(o.en, o.tg, "mu") + box(o.en, o.st, "md");
    for (const b of o.b) s += `<rect x="${f(X(b[0]) - st / 2)}" y="${Y(b[2])}" width="${f(X(b[1]) - X(b[0]) + st)}" height="${f(Y(b[3]) - Y(b[2]))}" class="mb" opacity="${o.q ? 0.16 : 0.24}"/>`;
    if (o.q) s += `<rect x="${f(X(o.q[0]) - st / 2)}" y="${Y(o.q[2])}" width="${f(X(o.q[1]) - X(o.q[0]) + st)}" height="${f(Y(o.q[3]) - Y(o.q[2]))}" class="mb" opacity=".34"/>`;
  }
  o.c.forEach((x, i) => { const k = x[3] >= x[0] ? "mu" : "md", h = Math.max(1.4, Math.abs(Y(x[0]) - Y(x[3]))), w = Math.max(1.8, st * 0.66); s += `<rect x="${f(X(i) - 0.6)}" y="${Y(x[1])}" width="1.2" height="${f(Y(x[2]) - Y(x[1]))}" class="${k}"/><rect x="${f(X(i) - w / 2)}" y="${Y(Math.max(x[0], x[3]))}" width="${f(w)}" height="${f(h)}" class="${k}"/>`; });
  if (full) (o.av ?? []).forEach(([name, v], j) => { const p = v.map((y, i) => [X(i), Y(y)]).filter(([, y]) => y > 6 && y < H0 - 34); if (!p.length) return; s += `<polyline fill="none" class="ma${j}" points="${p.map((q) => q.join()).join(" ")}"/><text class="mt${j}" x="${12 + j * 92}" y="18">${name}-${name === "50" ? "es" : "as"} átlag</text>`; });
  const tn = Math.max(3, Math.floor((W - R) / 100)); for (let j = 0; j < tn; j++) { const i = Math.round(((j + 0.4) / tn) * (n - 1)); s += `<text x="${X(i)}" y="${f(H0 - 11)}" text-anchor="middle">${o.tm[i]}</text>`; }
  if (full) {
    for (const l of o.l) s += `<line x1="${X(l[0])}" y1="${Y(l[1])}" x2="${X(l[2])}" y2="${Y(l[3])}" class="ml" ${o.pole ? 'marker-end="url(#mnyil)"' : ""}/>`; for (const q of o.o ?? []) s += `<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="${f(Math.max(8, st * 1.2))}" class="mo"/>`;
    for (const [p, t, k] of [[o.tg, "Cél", "u"], [o.en, o.s > 0 ? "Vétel" : "Eladás", "f"], [o.st, "Stop", "d"]] as [number, string, string][]) s += `<line x1="${X(o.i)}" x2="${f(W - R)}" y1="${Y(p)}" y2="${Y(p)}" class="mk${k}"/><rect x="${f(W - R + 2)}" y="${f(Y(p) - 13)}" width="${R - 6}" height="26" rx="6" class="m${k}"/><text class="mw" x="${f(W - R / 2 - 1)}" y="${f(Y(p) + 5)}" text-anchor="middle">${t}</text>`;
    for (const [i, p, no, t, an, dy] of o.m) { const tw = t.length * cw + 32; let x = an === "e" || an === "P" ? X(i) - tw - 2 : an === "m" ? X(i) - tw / 2 : an === "S" ? X(i) + 12 : X(i); x = Math.max(8, Math.min(W - tw - 6, x)); s += step(x, Math.max(16, Math.min(H0 - 34, Y(p) + dy)), no, t); }
  }
  if (low) {
    const y0 = H0 + 8, yh = RH - 20, all = o.rsi ? [18, 88] : [Math.min(...o.mc!.flat()), Math.max(...o.mc!.flat())], YR = (v: number) => +f(y0 + ((all[1] - Math.max(all[0], Math.min(all[1], v))) / (all[1] - all[0])) * yh), line = (v: number[], c: string) => `<polyline fill="none" class="${c}" points="${v.map((q, i) => X(i) + "," + YR(q)).join(" ")}"/>`;
    s += `<line x1="0" x2="${W}" y1="${H0}" y2="${H0}" class="mg"/><text x="${W - 10}" y="${o.mc && o.s < 0 ? y0 + yh : y0 + 14}" text-anchor="end">${o.rsi ? "RSI" : "MACD"}</text>`;
    if (o.rsi) { s += line(o.rsi, "mr"); if (full && o.ro) { const [a, b] = o.ro; s += `<line x1="${X(a)}" y1="${YR(o.rsi[a])}" x2="${X(b)}" y2="${YR(o.rsi[b])}" class="ml"/>${[a, b].map((q) => `<circle cx="${X(q)}" cy="${YR(o.rsi![q])}" r="6" class="mo"/>`).join("")}` + step(Math.min(W - 150, X(b) + 14), o.s < 0 ? y0 + yh - 8 : y0 + 14, 2, o.s < 0 ? "gyengébb RSI" : "erősebb RSI"); } }
    else { s += line(o.mc![0], "ma0") + line(o.mc![1], "ma1"); if (full) s += `<circle cx="${X(o.i)}" cy="${YR(o.mc![0][o.i])}" r="9" class="mo"/>` + step(Math.min(W - 112, X(o.i) + 14), o.s < 0 ? y0 + 12 : y0 + yh - 8, 2, "keresztez"); }
  }
  return `<svg viewBox="0 0 ${W} ${f(H)}" role="img" aria-label="Berajzolt minta, ${o.w}, ${o.day}"><defs><marker id="mnyil" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" class="mp"/></marker></defs>${s}</svg>`;
}
