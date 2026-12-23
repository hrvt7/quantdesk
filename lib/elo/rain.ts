// The stream's backdrop: numbers raining behind the chart. Every column is one real candle of the market on screen (its close, change, high, low), red if it fell.
import * as THREE from "three";
import type { Bar } from "../market";

const G = "0123456789.,%+-$";
export class Rain {
  private r: THREE.WebGLRenderer; private s = new THREE.Scene(); private cam = new THREE.Camera(); private txt: THREE.DataTexture; private raf = 0; private last = 0; private speed = 1; private want = 1; private kick = 0;
  private u: { t: { value: number }; res: { value: THREE.Vector2 }; kick: { value: number }; atlas: { value: THREE.Texture }; txt: { value: THREE.Texture } }; private size = () => { const e = this.canvas.parentElement!; this.r.setSize(e.clientWidth, e.clientHeight, false); this.u.res.value.set(e.clientWidth, e.clientHeight); };
  constructor(private canvas: HTMLCanvasElement, private calm: boolean) {
    this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false }); this.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const c = document.createElement("canvas"); c.width = 16 * 48; c.height = 64; const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.font = '600 46px "Geist Mono Variable", ui-monospace, monospace'; x.textAlign = "center"; x.textBaseline = "middle"; [...G].forEach((g, i) => x.fillText(g, i * 48 + 24, 34));
    const atlas = new THREE.CanvasTexture(c); atlas.generateMipmaps = false; atlas.minFilter = THREE.LinearFilter;
    this.txt = new THREE.DataTexture(new Uint8Array(128 * 64 * 4).fill(255), 128, 64); this.txt.magFilter = this.txt.minFilter = THREE.NearestFilter; this.txt.needsUpdate = true;
    this.u = { t: { value: 20 }, res: { value: new THREE.Vector2(1, 1) }, kick: { value: 0 }, atlas: { value: atlas }, txt: { value: this.txt } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthTest: false, vertexShader: "varying vec2 q; void main(){ q = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `uniform float t, kick; uniform vec2 res; uniform sampler2D atlas, txt; varying vec2 q;
        float h(float n){ return fract(sin(n * 91.345) * 47453.5453); }
        vec3 rain(float cw, float seed, float gain){ vec2 p = vec2(q.x, 1.0 - q.y) * res / vec2(cw, cw * 1.36); vec2 id = floor(p), f = fract(p); float k = h(id.x + seed), rows = res.y / (cw * 1.36), len = 9.0 + 15.0 * h(id.x * 1.7 + seed);
          float cyc = rows + len + 8.0, d = mod(t * (2.4 + 4.6 * k) + k * 173.0, cyc) - id.y; if (d < 0.0 || d > len || h(id.x * 3.1 + seed) > 0.8) return vec3(0.0);
          vec4 g = texture2D(txt, (vec2(mod(id.x + seed * 13.0, 128.0), mod(id.y, 64.0)) + 0.5) / vec2(128.0, 64.0)); float n = floor(g.r * 255.0 + 0.5); if (n > 15.5) return vec3(0.0);
          float ink = texture2D(atlas, vec2((n + clamp((f.x - 0.5) * 0.86 + 0.5, 0.02, 0.98)) / 16.0, 1.0 - f.y)).a, fade = pow(1.0 - d / len, 1.6), hot = smoothstep(1.4, 0.0, d);
          vec3 col = mix(vec3(0.15, 0.78, 0.68), vec3(1.0, 0.29, 0.32), step(0.5, g.g)); return mix(col, vec3(1.0), hot * 0.7) * ink * (fade * 0.42 + hot * 0.5) * gain; }
        void main(){ vec3 c = rain(13.0, 1.0, 0.42) + rain(21.0, 7.0, 0.72); c *= (1.0 + kick * 0.9) * mix(0.3, 1.0, max(smoothstep(0.3, 0.46, q.x), smoothstep(0.74, 0.62, q.y))); float a = max(max(c.r, c.g), max(c.b, 0.0001)); gl_FragColor = vec4(c / a, min(a, 1.0)); }` });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); quad.frustumCulled = false; this.s.add(quad); this.size(); window.addEventListener("resize", this.size); window.addEventListener("elo:size", this.size); this.raf = requestAnimationFrame(this.frame);
  }
  private frame = (n: number) => { const dt = Math.min(60, n - this.last || 16); this.last = n; this.kick *= Math.exp(-dt / 1100); this.speed += (this.want - this.speed) * (1 - Math.exp(-dt / 1800)); if (!this.calm) this.u.t.value += (dt / 1000) * this.speed; this.u.kick.value = this.kick; this.r.render(this.s, this.cam); if (!this.calm) this.raf = requestAnimationFrame(this.frame); };
  /** New candles for the columns; busy is volatility 0–1: a lively market rains faster. */
  feed(b: Bar[], fmt: (p: number) => string, busy: number) {
    if (!b.length) return; this.want = 0.6 + busy * 1.3; const d = this.txt.image.data as Uint8Array;
    for (let c = 0; c < 128; c++) { const q = b[Math.max(0, b.length - 1 - ((c * 53) % Math.min(128, b.length)))], ch = (q.close / q.open - 1) * 100, s = `${fmt(q.close)} ${ch < 0 ? "-" : "+"}${Math.abs(ch).toFixed(2)}% ${fmt(q.high)} ${fmt(q.low)}  `;
      for (let r = 0; r < 64; r++) { const g = G.indexOf(s[(r + c * 7) % s.length]), o = (r * 128 + c) * 4; d[o] = g < 0 ? 255 : g; d[o + 1] = q.close < q.open ? 255 : 0; d[o + 3] = 255; } }
    this.txt.needsUpdate = true; if (this.calm) this.frame(performance.now());
  }
  pulse() { this.kick = 1; }
  dispose() { cancelAnimationFrame(this.raf); window.removeEventListener("resize", this.size); window.removeEventListener("elo:size", this.size); this.r.dispose(); }
}
