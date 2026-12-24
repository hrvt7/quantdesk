// Shared by the stream (lib/elo/voice.ts) and the recorder (scripts/voice.mjs): how a line is cut into sentences, how fast it is read and how long the pauses are.
export const VOICE = "af_heart", SPEED = 0.94;
/** Name of the recording of a line: any change of the words gives another name, so an old recording can never be played for a new text. */
export function keyOf(t: string) { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = (Math.imul(b, 33) + c) >>> 0; } return a.toString(36) + b.toString(36); }
/** Whole sentences, not cut after an abbreviation like U.S.; a very short one stays with the next. The model takes about 400 characters at once, so a very long one is cut at a comma. */
export function sentences(t: string): string[] {
  const out: string[] = []; for (const w of t.split(/\s+/)) { const L = out[out.length - 1]; if (L == null || (/[.!?]["”]?$/.test(L) && !/(^|\s|\.)[A-Z]\.$/.test(L) && L.length >= 18)) out.push(w); else out[out.length - 1] = `${L} ${w}`; }
  return out.flatMap((s) => { const p: string[] = []; while (s.length > 330) { const i = s.lastIndexOf(", ", 300); if (i < 60) break; p.push(s.slice(0, i + 1)); s = s.slice(i + 2); } return [...p, s]; }).filter((s) => /[a-z0-9]/i.test(s));
}
/** Pause after a sentence in seconds: longer after a long one, never exactly the same. */
export const pause = (s: string, i: number) => 0.3 + Math.min(0.18, s.length / 900) + ((i * 7) % 5) * 0.025;
