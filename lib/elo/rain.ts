// The backdrop of the public pages: the markets' tickers and signs raining behind the chart. The market on screen appears more often and in the colour of its day.
import * as THREE from "three";

const T = ["XAU", "BTC", "NVDA", "EUR", "USD", "QQQ", "₿", "ANT", "€", "$", "Au", "NDX"], N = T.length, OWN: Record<string, number[]> = { GOLD: [0, 10], BTC: [1, 6], NVDA: [2], ANT: [7], EURUSD: [3, 4, 8, 9], QQQ: [5, 11] };
export class Rain {
  private r: THREE.WebGLRenderer; private s = new THREE.Scene(); private cam = new THREE.Camera(); private txt: THREE.DataTexture; private raf = 0; private last = 0; private speed = 1; private want = 1; private kick = 0;
  private u: { t: { value: number }; res: { value: THREE.Vector2 }; kick: { value: number }; atlas: { value: THREE.Texture }; txt: { value: THREE.Texture } }; private size = () => { const e = this.canvas.parentElement!; this.r.setSize(e.clientWidth, e.clientHeight, false); this.u.res.value.set(e.clientWidth, e.clientHeight); };
  constructor(private canvas: HTMLCanvasElement, private calm: boolean) {
    this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false }); this.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const c = document.createElement("canvas"); c.width = N * 112; c.height = 80; const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
    // tickers as words; the signs as coins, gold as three bars
    const coin = (cx: number, g: string) => { x.lineWidth = 5; x.beginPath(); x.arc(cx, 40, 33, 0, 7); x.stroke(); x.font = '700 42px "Helvetica Neue", Arial, sans-serif'; x.fillText(g, cx, 42); }, poly = (p: number[][]) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
    T.forEach((g, k) => { const cx = k * 112 + 56; x.strokeStyle = "#fff";
      if (g === "Au") for (const [bx, by] of [[0, 8], [-25, 42], [25, 42]]) poly([[cx + bx - 13, by], [cx + bx + 13, by], [cx + bx + 22, by + 28], [cx + bx - 22, by + 28]]);
      else if (g.length === 1) coin(cx, g); else { x.font = `600 ${g.length > 3 ? 42 : 50}px "Geist Mono Variable", ui-monospace, monospace`; x.fillText(g, cx, 43); } });
    const atlas = new THREE.CanvasTexture(c); atlas.generateMipmaps = false; atlas.minFilter = THREE.LinearFilter;
    this.txt = new THREE.DataTexture(new Uint8Array(128 * 64 * 4).fill(255), 128, 64); this.txt.magFilter = this.txt.minFilter = THREE.NearestFilter; this.txt.needsUpdate = true;
    this.u = { t: { value: 20 }, res: { value: new THREE.Vector2(1, 1) }, kick: { value: 0 }, atlas: { value: atlas }, txt: { value: this.txt } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthTest: false, vertexShader: "varying vec2 q; void main(){ q = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `uniform float t, kick; uniform vec2 res; uniform sampler2D atlas, txt; varying vec2 q;
        float h(float n){ return fract(sin(n * 91.345) * 47453.5453); }
        vec3 rain(float cw, float seed, float gain){ vec2 p = vec2(q.x, 1.0 - q.y) * res / vec2(cw, cw * 0.72); vec2 id = floor(p), f = fract(p); float k = h(id.x + seed), rows = res.y / (cw * 0.72), len = 4.0 + 8.0 * h(id.x * 1.7 + seed);
          float cyc = rows + len + 5.0, d = mod(t * (1.1 + 2.3 * k) + k * 173.0, cyc) - id.y; if (d < 0.0 || d > len || h(id.x * 3.1 + seed) > 0.72) return vec3(0.0);
          vec4 g = texture2D(txt, (vec2(mod(id.x + seed * 13.0, 128.0), mod(id.y, 64.0)) + 0.5) / vec2(128.0, 64.0)); float n = floor(g.r * 255.0 + 0.5); if (n > 11.5) return vec3(0.0);
          float ink = texture2D(atlas, vec2((n + clamp(f.x, 0.01, 0.99)) / 12.0, 1.0 - f.y)).a, fade = pow(1.0 - d / len, 1.6), hot = smoothstep(1.4, 0.0, d);
          vec3 col = g.g < 0.25 ? vec3(0.5, 0.57, 0.78) : g.g < 0.75 ? vec3(0.15, 0.82, 0.7) : vec3(1.0, 0.3, 0.33); return mix(col, vec3(1.0), hot * 0.7) * ink * (fade * 0.42 + hot * 0.5) * gain; }
        void main(){ vec3 c = rain(38.0, 1.0, 0.6) + rain(62.0, 7.0, 1.0); c *= (1.0 + kick * 0.9) * mix(0.3, 1.0, max(smoothstep(0.3, 0.46, q.x), smoothstep(0.74, 0.62, q.y))); float a = max(max(c.r, c.g), max(c.b, 0.0001)); gl_FragColor = vec4(c / a, min(a, 1.0)); }` });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); quad.frustumCulled = false; this.s.add(quad); this.size(); window.addEventListener("resize", this.size); window.addEventListener("elo:size", this.size); this.raf = requestAnimationFrame(this.frame);
  }
  private frame = (n: number) => { const dt = Math.min(60, n - this.last || 16); this.last = n; this.kick *= Math.exp(-dt / 1100); this.speed += (this.want - this.speed) * (1 - Math.exp(-dt / 1800)); if (!this.calm) this.u.t.value += (dt / 1000) * this.speed; this.u.kick.value = this.kick; this.r.render(this.s, this.cam); if (!this.calm) this.raf = requestAnimationFrame(this.frame); };
  /** The market on screen, whether it is up today, and its volatility 0–1: a lively market rains faster. */
  feed(key: string, up: boolean, busy: number) {
    this.want = 0.6 + busy * 1.3; const sig = `${key}${up}`; if (sig === this.sig) return; this.sig = sig; const d = this.txt.image.data as Uint8Array, own = OWN[key] ?? [], h = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < 128 * 64; i++) { const mine = own.length > 0 && h(i + 3) < 0.4, t = mine ? own[Math.floor(h(i + 7) * own.length)] : Math.floor(h(i + 11) * N); d[i * 4] = t; d[i * 4 + 1] = own.includes(t) ? (up ? 128 : 255) : 0; d[i * 4 + 3] = 255; }
    this.txt.needsUpdate = true; if (this.calm) this.frame(performance.now());
  }
  private sig = "";
  pulse() { this.kick = 1; }
  dispose() { cancelAnimationFrame(this.raf); window.removeEventListener("resize", this.size); window.removeEventListener("elo:size", this.size); this.r.dispose(); }
}
