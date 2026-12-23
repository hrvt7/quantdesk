// Plays the AI trader's lines. The speech is made in the browser by public/voice.js; if that cannot load, the computer's own voice is used.
export type VoiceState = { on: boolean; ready: boolean; pct: number; own: boolean };
type Sound = { pcm: Float32Array | null; rate: number };
export class Voice {
  state: VoiceState = { on: false, ready: false, pct: 0, own: false };
  private ctx: AudioContext | null = null; private w: Worker | null = null; private wait = new Map<number, (s: Sound) => void>(); private n = 0; private slow = 0; private lost = 0; private src: AudioBufferSourceNode | null = null; private cut: (() => void) | null = null;
  constructor(private change: (s: VoiceState) => void) {}
  private own = () => {};
  private set(x: Partial<VoiceState>) { this.state = { ...this.state, ...x }; this.change(this.state); }
  /** Browsers allow sound after a click; OBS allows it at once. Returns whether it is allowed. */
  async start(): Promise<boolean> {
    this.ctx ??= new AudioContext(); if (this.ctx.state !== "running") await Promise.race([this.ctx.resume(), new Promise((r) => setTimeout(r, 400))]); if ((this.ctx.state as string) !== "running") return false;
    if (this.w || this.state.own) return true; this.set({ on: true });
    this.w = new Worker("/voice.js", { type: "module" }); const own = (this.own = () => { this.w?.terminate(); this.w = null; this.wait.forEach((f) => f({ pcm: null, rate: 0 })); this.wait.clear(); this.set({ own: true, ready: "speechSynthesis" in window }); });
    this.w.onerror = own; this.w.onmessage = ({ data: m }) => { if (m.kind === "load") { if (m.pct !== this.state.pct && !this.state.ready) this.set({ pct: m.pct }); } else if (m.kind === "ready") this.set({ ready: true }); else if (m.kind === "fail") own(); else { this.wait.get(m.id)?.(m); this.wait.delete(m.id); } };
    return true;
  }
  /** Makes the sound; `play` starts it and resolves at its end. Null when there is no voice (yet). */
  async say(text: string): Promise<{ sec: number; play: () => Promise<void> } | null> {
    if (!this.state.ready) return null; if (this.ctx && this.ctx.state !== "running") { this.ctx.resume().catch(() => null); await new Promise((r) => setTimeout(r, 300)); if ((this.ctx.state as string) !== "running") return null; }
    if (this.state.own) return { sec: text.length / 15, play: () => new Promise((done) => { const u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; u.onend = u.onerror = () => done(); this.cut = () => { speechSynthesis.cancel(); done(); }; speechSynthesis.speak(u); }) };
    const t0 = performance.now(), parts: Sound[] = []; for (const t of split(text)) { const id = ++this.n, s = await new Promise<Sound>((r) => { this.wait.set(id, r); setTimeout(() => { if (this.wait.delete(id)) { this.lost++; r({ pcm: null, rate: 0 }); if (this.lost >= 3) this.own(); } }, 90e3); this.w!.postMessage({ id, text: t, voice: "af_heart" }); }); if (s.pcm) { parts.push(s); this.lost = 0; } if (this.state.own) return null; } if (!parts.length || !this.ctx) return null;
    const rate = parts[0].rate, gap = Math.round(rate * 0.12), len = parts.reduce((a, p) => a + p.pcm!.length + gap, 0), buf = this.ctx.createBuffer(1, len, rate); let at = 0; for (const p of parts) { buf.copyToChannel(p.pcm as Float32Array<ArrayBuffer>, 0, at); at += p.pcm!.length + gap; }
    this.slow = performance.now() - t0 > buf.duration * 1000 ? this.slow + 1 : 0; if (this.slow >= 3) this.own();   // this computer makes speech slower than it is spoken
    return { sec: buf.duration, play: () => new Promise((done) => { const s = this.ctx!.createBufferSource(); s.buffer = buf; s.connect(this.ctx!.destination); s.onended = () => done(); this.src = s; this.cut = () => { try { s.stop(); } catch { /* already over */ } done(); }; s.start(); setTimeout(done, buf.duration * 1000 + 3000); }) };   // the end is never waited for in vain
  }
  stop() { this.cut?.(); this.cut = null; }
  dispose() { this.stop(); this.w?.terminate(); this.ctx?.close().catch(() => null); }
}
/** The voice model takes about 400 characters at once. */
const split = (t: string) => { const out: string[] = []; for (const s of t.match(/[^.!?]+[.!?]*\s*/g) ?? [t]) { if (out.length && (out[out.length - 1] + s).length < 280) out[out.length - 1] += s; else out.push(s); } return out.map((x) => x.trim()).filter((x) => /[a-z0-9]/i.test(x)); };
