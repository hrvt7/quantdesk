// The backdrop of the public pages: a quiet night sky drifting slowly past. Drawn on a plain canvas about 30 times a second; nothing in it asks for attention.
type Star = { x: number; y: number; z: number; r: number; a: number; tw: number; ph: number; c: string };
export class Stars {
  private g: CanvasRenderingContext2D; private s: Star[] = []; private W = 0; private H = 0; private raf = 0; private last = 0; private t = 0;
  constructor(private canvas: HTMLCanvasElement, private calm: boolean) { this.g = canvas.getContext("2d")!; this.size(); window.addEventListener("resize", this.size); window.addEventListener("elo:size", this.size); this.raf = requestAnimationFrame(this.frame); }
  private size = () => {
    const e = this.canvas.parentElement!, w = e.clientWidth, h = e.clientHeight, d = Math.min(2, (window.devicePixelRatio || 1) * (this.canvas.getBoundingClientRect().width / (w || 1) || 1)); if (w === this.W && h === this.H && this.canvas.width === Math.round(w * d)) return;
    this.W = w; this.H = h; this.canvas.width = Math.round(w * d); this.canvas.height = Math.round(h * d); this.g.setTransform(d, 0, 0, d, 0, 0);
    let q = 7; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }, n = Math.round((w * h) / 2600);   // the same sky every time
    // most stars are faint and far, a few are near and bright; along one diagonal they stand closer, like the Milky Way
    this.s = Array.from({ length: n }, (_, i) => { const z = rnd() ** 2.4, band = i % 3 === 0, x = rnd() * w, y = band ? h * (0.95 - (x / w) * 0.85) + (rnd() + rnd() + rnd() - 1.5) * h * 0.2 : rnd() * h; return { x, y, z, r: 0.35 + z * 1.15, a: 0.16 + z * 0.7, tw: 0.2 + rnd() * 0.7, ph: rnd() * 6.3, c: rnd() < 0.16 ? "255,226,196" : rnd() < 0.3 ? "186,204,255" : "238,242,255" }; });
    if (this.calm) this.paint();
  };
  private paint() {
    const g = this.g, W = this.W, H = this.H; g.clearRect(0, 0, W, H);
    for (const s of this.s) { const v = 0.25 + s.z * 1.5, x = (((s.x - this.t * v) % W) + W) % W, y = (((s.y + this.t * v * 0.22) % H) + H) % H, a = s.a * (0.78 + 0.22 * Math.sin(this.t * s.tw + s.ph)); g.fillStyle = `rgba(${s.c},${a.toFixed(3)})`; g.beginPath(); g.arc(x, y, s.r, 0, 6.3); g.fill(); if (s.z > 0.82) { g.fillStyle = `rgba(${s.c},${(a * 0.13).toFixed(3)})`; g.beginPath(); g.arc(x, y, s.r * 3.6, 0, 6.3); g.fill(); } }
  }
  private frame = (n: number) => { if (!this.calm) this.raf = requestAnimationFrame(this.frame); if (n - this.last < 32) return; this.t += this.last ? Math.min(100, n - this.last) / 1000 : 0; this.last = n; this.paint(); };
  dispose() { cancelAnimationFrame(this.raf); window.removeEventListener("resize", this.size); window.removeEventListener("elo:size", this.size); }
}
