// Plays the AI trader's lines (Dec 24, Ádám chose sample 2: the same voice at full quality). Lines that never change were recorded and mastered beforehand (public/voice, scripts/voice.mjs);
// lines with fresh numbers are made in the browser by public/voice.js and go through the same kind of mastering. If neither works the line stays as text: the computer's robot voice is never used.
import { SPEED, VOICE, keyOf, pause, sentences } from "./speech";
export type VoiceState = { on: boolean; ready: boolean; pct: number };
type Sound = { pcm: Float32Array | null; rate: number };
/** Makes a chain that sounds like the recordings: less rumble, a little warmth and air, even loudness. Returns its entrance. */
export function master(ctx: BaseAudioContext, to: AudioNode): AudioNode {
  const eq = (type: BiquadFilterType, f: number, gain = 0, Q = 1) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.gain.value = gain; b.Q.value = Q; return b; };
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 2.5; comp.attack.value = 0.008; comp.release.value = 0.12; comp.knee.value = 6; const gain = ctx.createGain(); gain.gain.value = GAIN;
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -2.5; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.06; lim.knee.value = 0; const back = ctx.createGain(); back.gain.value = 0.86;   // the browser's compressor lifts the level by itself; this takes it back
  const c = [eq("highpass", 70), eq("peaking", 180, 2), eq("peaking", 3200, -1.5, 1.2), eq("highshelf", 9000, 2), comp, gain, lim, back]; c.reduce((a, b) => (a.connect(b), b)); back.connect(to); return c[0];
}
const GAIN = 1.3;
export class Voice {
  state: VoiceState = { on: false, ready: false, pct: 0 };
  private ctx: AudioContext | null = null; private inp: AudioNode | null = null; private w: Worker | null = null; private wait = new Map<number, (s: Sound) => void>(); private n = 0; private lost = 0; private live = false; private rec: Promise<Set<string>> | null = null; private src: AudioBufferSourceNode | null = null; private cut: (() => void) | null = null;
  constructor(private change: (s: VoiceState) => void) {}
  private set(x: Partial<VoiceState>) { this.state = { ...this.state, ...x }; this.change(this.state); }
  /** Browsers allow sound after a click; OBS allows it at once. Returns whether it is allowed. */
  async start(): Promise<boolean> {
    this.ctx ??= new AudioContext(); if (this.ctx.state !== "running") await Promise.race([this.ctx.resume(), new Promise((r) => setTimeout(r, 400))]); if ((this.ctx.state as string) !== "running") return false;
    if (this.w || this.rec) return true; this.set({ on: true }); this.inp = master(this.ctx, this.ctx.destination); this.rec = fetch("/voice/index.json").then((r) => (r.ok ? r.json() : [])).then((x: string[]) => new Set(x), () => new Set<string>());
    this.w = new Worker("/voice.js", { type: "module" }); this.w.onerror = this.stopLive;
    this.w.onmessage = ({ data: m }) => { if (m.kind === "load") { if (m.pct !== this.state.pct && !this.state.ready) this.set({ pct: m.pct }); } else if (m.kind === "ready") { this.live = true; this.set({ ready: true }); } else if (m.kind === "fail") this.stopLive(); else { this.wait.get(m.id)?.(m); this.wait.delete(m.id); } };
    return true;
  }
  /** Live speech does not work on this computer: the recordings go on, the other lines stay as text. */
  private stopLive = () => { this.w?.terminate(); this.w = null; this.live = false; this.wait.forEach((f) => f({ pcm: null, rate: 0 })); this.wait.clear(); this.set({ ready: true }); };
  /** Makes the sound; `play` starts it and resolves at its end. Null when this line cannot be spoken (yet). */
  async say(text: string): Promise<{ sec: number; play: () => Promise<void> } | null> {
    const ctx = this.ctx; if (!ctx || !this.rec) return null; if (ctx.state !== "running") { ctx.resume().catch(() => null); await new Promise((r) => setTimeout(r, 300)); if ((ctx.state as string) !== "running") return null; }
    const key = keyOf(text); if ((await this.rec).has(key)) { const b = await fetch(`/voice/${key}.ogg`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((x) => ctx.decodeAudioData(x)).catch(() => null); if (b) return this.sound(b, ctx.destination); }
    if (!this.live) return null;
    const parts: { pcm: Float32Array; gap: number }[] = [], until = performance.now() + 14e3; let rate = 24000;   // a computer that needs longer for a line would leave silence on the stream
    for (const [i, t] of sentences(text).entries()) {
      const id = ++this.n, s = await new Promise<Sound>((r) => { this.wait.set(id, r); setTimeout(() => { if (this.wait.delete(id)) r({ pcm: null, rate: 0 }); }, Math.max(100, until - performance.now())); this.w?.postMessage({ id, text: t, voice: VOICE, speed: SPEED }); });
      if (!s.pcm) { if (++this.lost >= 3) this.stopLive(); return null; } rate = s.rate; parts.push({ pcm: trim(s.pcm), gap: Math.round(s.rate * pause(t, i)) });
    }
    this.lost = 0; if (!parts.length) return null; const buf = ctx.createBuffer(1, parts.reduce((a, p) => a + p.pcm.length + p.gap, 0), rate); let at = 0; for (const p of parts) { buf.copyToChannel(p.pcm as Float32Array<ArrayBuffer>, 0, at); at += p.pcm.length + p.gap; }
    return this.sound(buf, this.inp!);
  }
  private sound(b: AudioBuffer, to: AudioNode) { return { sec: b.duration, play: () => new Promise<void>((done) => { const s = this.ctx!.createBufferSource(); s.buffer = b; s.connect(to); s.onended = () => done(); this.src = s; this.cut = () => { try { s.stop(); } catch { /* already over */ } done(); }; s.start(); setTimeout(done, b.duration * 1000 + 3000); }) }; }   // the end is never waited for in vain
  stop() { this.cut?.(); this.cut = null; }
  dispose() { this.stop(); this.w?.terminate(); this.ctx?.close().catch(() => null); }
}
/** Silence around a sentence is cut, the pause is ours. */
const trim = (a: Float32Array) => { let i = 0, j = a.length; while (i < j && Math.abs(a[i]) < 0.003) i++; while (j > i && Math.abs(a[j - 1]) < 0.003) j--; return a.slice(Math.max(0, i - 480), Math.min(a.length, j + 960)); };
