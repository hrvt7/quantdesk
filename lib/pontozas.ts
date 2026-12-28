// The score on a market card: where the market stands now, by fixed rules, not where it will go (Dec 28, Ádám: "így kap egy ilyen pontozást").
// Half of it is the direction on four timeframes, half is how the last 24 hours compare with a usual day of the same market.
export type Row = { key: string; on: number; of: number; side: -1 | 0 | 1; word: string };
export type Score = { v: number; word: "Esik" | "Inkább esik" | "Vegyes" | "Inkább emelkedik" | "Emelkedik"; side: -1 | 0 | 1; rows: Row[] };
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/** tr: directions (−1, 0 = not enough data, 1), short to long. ch: 24-hour change, typ: a usual one, both in %. ratio: how lively it is against its own usual (1 = usual). soon: hours to the next big release. hot: fresh attack headlines. null: nothing to score yet. */
export function score(x: { tr: number[]; ch: number; typ: number; ratio: number | null; soon: number | null; hot: boolean }): Score | null {
  const t = x.tr.filter(Boolean); if (t.length < 2) return null;
  const dir = t.reduce((a, b) => a + b, 0) / t.length, push = x.typ > 0 ? clamp(x.ch / x.typ / 2, -1, 1) : 0, v = Math.round(((dir + push) / 2) * 100);
  const up = t.filter((d) => d > 0).length, dn = t.length - up, big = Math.max(up, dn), mv = x.typ > 0 ? Math.abs(x.ch) / x.typ : 0, near = x.soon != null && x.soon <= 24;
  const rows: Row[] = [
    { key: "Irány", on: big, of: t.length, side: up === dn ? 0 : up > dn ? 1 : -1, word: up === dn ? "fele-fele" : `${big}/${t.length} ${up > dn ? "föl" : "le"}` },
    { key: "24 óra", on: clamp(Math.ceil(mv * 2), 0, 5), of: 5, side: mv < 0.25 ? 0 : x.ch > 0 ? 1 : -1, word: mv < 0.25 ? "alig mozdult" : mv < 0.75 ? "kis mozgás" : mv < 1.5 ? "szokásos nap" : "nagy mozgás" },
  ];
  if (x.ratio != null) rows.push({ key: "Élénkség", on: clamp(Math.round(x.ratio * 2.5), 0, 5), of: 5, side: 0, word: x.ratio < 0.7 ? "csendes" : x.ratio < 1.3 ? "szokásos" : "élénk" });
  rows.push({ key: "Hír, adat", on: (near ? 3 : 0) + (x.hot ? 2 : 0), of: 5, side: 0, word: near && x.hot ? "adat jön, friss hír" : near ? "nagy adat 24 órán belül" : x.hot ? "friss hír" : "nyugodt" });
  return { v, word: v <= -60 ? "Esik" : v <= -20 ? "Inkább esik" : v < 20 ? "Vegyes" : v < 60 ? "Inkább emelkedik" : "Emelkedik", side: v <= -20 ? -1 : v >= 20 ? 1 : 0, rows };
}
