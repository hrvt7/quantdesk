// 3D chart of the live page. Everything is drawn from shared geometry in a handful of draw calls, and frames are only rendered
// while something moves, so a phone neither stutters nor heats up. Depth means something: the deeper a candle, the larger its volume.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Bar } from "../market";
import type { Draw } from "./events";

const STEP = 0.3, MAX = 360, UP = new THREE.Color("#f1f4f8"), DOWN = new THREE.Color("#ff2f55"), INK = "#a9b8ff", FOG = "#0c0f12";
export type Safe = { l: number; t: number; r: number; b: number };
type Item = { d: Draw; g: THREE.Group; born: number; dead: number; parts: THREE.Mesh[]; label?: HTMLDivElement };
const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

export class EloScene {
  private r: THREE.WebGLRenderer; private s = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(26, 1, 1, 260);
  private bodies: THREE.InstancedMesh; private wicks: THREE.InstancedMesh; private sizeB: THREE.InstancedBufferAttribute; private sizeW: THREE.InstancedBufferAttribute;
  private grid: THREE.LineSegments; private glow: THREE.Sprite; private price: THREE.Mesh; private lamp = new THREE.PointLight("#ffffff", 6, 9, 1.8);
  private bars: Bar[] = []; private sec = 900; private idx = new Map<number, number>(); private items = new Map<string, Item>(); private order = 0;
  private W = 1; private H = 1; private safe: Safe = { l: 0, t: 0, r: 0, b: 0 }; private raf = 0; private still = 0; private last = 0; private slow = 0; private seen = 0; private dpr: number;
  private now = { yaw: 0.42, pitch: 0.2, count: 90, end: 0, mid: 0, span: 0, close: 0, dyaw: 0, dpitch: 0 }; private to = { yaw: 0.42, pitch: 0.2, count: 90, end: 0, dyaw: 0, dpitch: 0 };
  private ticks: HTMLDivElement[] = []; private times: HTMLDivElement[] = []; private tag: HTMLDivElement; private tip: HTMLDivElement; private hover = -1;
  private box = new THREE.BoxGeometry(1, 1, 1); private mats = new Map<string, THREE.MeshBasicMaterial>(); private intro = 0; private clear: (() => void)[] = [];
  /** The stream view: numbers raining behind the chart, a slow camera, a ripple on every price change. Always rendering.
   *  Every column of the rain is one real candle of the market on screen: its close, high, low and change, rose if it fell. */
  private air: { u: { [k: string]: { value: unknown } }; txt: THREE.DataTexture; ring: THREE.Mesh; at: number; was: number; kick: number; fed: number } | null = null;
  onAir() {
    const G = "0123456789.,%+-$ ", c = document.createElement("canvas"); c.width = 16 * 48; c.height = 64; const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.font = '600 46px "Geist Mono Variable", ui-monospace, monospace'; x.textAlign = "center"; x.textBaseline = "middle"; [...G].slice(0, 16).forEach((g, i) => x.fillText(g, i * 48 + 24, 34));
    const atlas = new THREE.CanvasTexture(c); atlas.generateMipmaps = false; atlas.minFilter = THREE.LinearFilter;
    const txt = new THREE.DataTexture(new Uint8Array(128 * 64 * 4), 128, 64); txt.magFilter = txt.minFilter = THREE.NearestFilter; txt.wrapS = txt.wrapT = THREE.RepeatWrapping;
    const u = { t: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, kick: { value: 0 }, speed: { value: 1 }, atlas: { value: atlas }, txt: { value: txt } };
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: "varying vec2 q; void main(){ q = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.999, 1.0); }",
      fragmentShader: `uniform float t, kick, speed; uniform vec2 res; uniform sampler2D atlas, txt; varying vec2 q;
        float h(float n){ return fract(sin(n * 91.345) * 47453.5453); }
        vec3 rain(float cw, float seed, float gain){ vec2 p = vec2(q.x, 1.0 - q.y) * res / vec2(cw, cw * 1.36); vec2 id = floor(p), f = fract(p); float k = h(id.x + seed), rows = res.y / (cw * 1.36), len = 9.0 + 15.0 * h(id.x * 1.7 + seed);
          float cyc = rows + len + 8.0, head = mod(t * (2.4 + 4.6 * k) * speed + k * 173.0, cyc), d = head - id.y; if (d < 0.0 || d > len || h(id.x * 3.1 + seed) > 0.8) return vec3(0.0);
          vec4 g = texture2D(txt, (vec2(mod(id.x + seed * 13.0, 128.0), mod(id.y, 64.0)) + 0.5) / vec2(128.0, 64.0)); float n = floor(g.r * 255.0 + 0.5); if (n > 15.5) return vec3(0.0);
          float ink = texture2D(atlas, vec2((n + clamp((f.x - 0.5) * 0.86 + 0.5, 0.02, 0.98)) / 16.0, 1.0 - f.y)).a, fade = pow(1.0 - d / len, 1.6), hot = smoothstep(1.4, 0.0, d);
          vec3 col = mix(vec3(0.55, 0.62, 0.95), vec3(1.0, 0.24, 0.38), step(0.5, g.g)); return mix(col, vec3(1.0), hot * 0.75) * ink * (fade * 0.5 + hot * 0.65) * gain; }
        void main(){ vec3 c = rain(13.0, 1.0, 0.42) + rain(21.0, 7.0, 0.8); float w = smoothstep(0.0, 0.5, abs(q.y - 0.42)) * 0.45 + 0.55; c *= w * (1.0 + kick * 0.9) * mix(0.3, 1.0, max(smoothstep(0.3, 0.46, q.x), smoothstep(0.74, 0.62, q.y))) * mix(0.3, 1.0, smoothstep(0.13, 0.2, q.y)); float a = max(max(c.r, c.g), max(c.b, 0.0001)); gl_FragColor = vec4(c / a, min(a, 1.0)); }` });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); quad.frustumCulled = false; quad.renderOrder = -10; this.s.add(quad);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide })); this.s.add(ring);
    this.air = { u, txt, ring, at: -1e9, was: 0, kick: 0, fed: 0 }; this.wake();
  }
  /** Writes the candles into the rain, one per column. */
  private feed() {
    const A = this.air!, b = this.bars, d = A.txt.image.data as Uint8Array, G = "0123456789.,%+-$"; if (!b.length) return;
    for (let c = 0; c < 128; c++) { const q = b[Math.max(0, b.length - 1 - ((c * 53) % Math.min(128, b.length)))], ch = (q.close / q.open - 1) * 100, s = `${this.fmt(q.close)} ${ch < 0 ? "-" : "+"}${Math.abs(ch).toFixed(2)}% ${this.fmt(q.high)} ${this.fmt(q.low)}  `;
      for (let r = 0; r < 64; r++) { const g = G.indexOf(s[(r + c * 7) % s.length]), o = (r * 128 + c) * 4; d[o] = g < 0 ? 255 : g; d[o + 1] = q.close < q.open ? 255 : 0; d[o + 3] = 255; } }
    A.txt.needsUpdate = true;
  }
  /** Volatility 0–1 of the market on screen: the rain falls faster when it is busy. */
  /** Distance between our data and the printed price, so the axis still shows round numbers. */
  shift = 0;
  mood(vol: number) { this.want = 0.6 + vol * 1.3; }
  private want = 1; private get lw() { return this.air ? 8.8 : 6.8; }
  private onStage(t: number, dt: number, x: number, y: number, col: THREE.Color) {
    const A = this.air!, u = A.u as Record<string, { value: number }>; if (t - A.fed > 60000 || !A.fed) { A.fed = t; this.feed(); } if (this.calm) return;
    const shots = [[0.4, 0.17, 1], [0.7, 0.11, 0.62], [0.1, 0.3, 0.8], [-0.42, 0.14, 0.6]], sh = shots[Math.floor(Math.max(0, t - this.intro) / 20000) % 4]; this.to.yaw = sh[0]; this.to.pitch = sh[1]; this.to.count = Math.round(this.home.count * sh[2]);
    this.to.dyaw = Math.sin(t / 5200) * 0.07; this.to.dpitch = Math.sin(t / 7300) * 0.025;
    const c = this.now.close; if (A.was && Math.abs(c - A.was) > 1e-9 && t - A.at > 900) { A.at = t; A.kick = 1; (A.ring.material as THREE.MeshBasicMaterial).color.copy(col); } A.was = c; A.kick *= Math.exp(-dt / 1100);
    u.t.value += (dt / 1000) * this.want; u.kick.value = A.kick; (A.u.res.value as THREE.Vector2).set(this.W, this.H);
    const q = Math.min(1, (t - A.at) / 1300); A.ring.position.set(x, y, 1.2); A.ring.quaternion.copy(this.cam.quaternion); A.ring.scale.setScalar(0.15 + 1.5 * (1 - Math.pow(1 - q, 3))); (A.ring.material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - q);
  }
  stats = { frames: 0, ms: 0 }; onPan?: (away: boolean) => void;

  constructor(private canvas: HTMLCanvasElement, private over: HTMLDivElement, private fmt: (p: number) => string, private calm: boolean) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.dpr = Math.min(window.devicePixelRatio || 1, 2); this.r.setPixelRatio(this.dpr); this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.12;
    const pm = new THREE.PMREMGenerator(this.r), env = new RoomEnvironment(); this.s.environment = pm.fromScene(env, 0.05).texture; this.s.environmentIntensity = 0.42; pm.dispose();
    this.s.fog = new THREE.Fog(FOG, 30, 90);
    const key = new THREE.DirectionalLight("#ffffff", 1.9); key.position.set(6, 12, 14); this.s.add(key, this.lamp);
    const mk = (rad: number, seg: number, rough: number) => {
      const g = new RoundedBoxGeometry(1, 1, 1, seg, 0.2), p = g.attributes.position, c = new Float32Array(p.count * 3), o = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count * 3; i++) { const v = p.array[i]; c[i] = Math.sign(v) || 1; o[i] = (v - c[i] * 0.3) / 0.2; }
      g.setAttribute("aCorner", new THREE.BufferAttribute(c, 3)); g.setAttribute("aOff", new THREE.BufferAttribute(o, 3));
      const size = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); size.setUsage(THREE.DynamicDrawUsage); g.setAttribute("aSize", size);
      const m = new THREE.MeshStandardMaterial({ roughness: rough, metalness: 0.05 });
      // the rounding keeps its size however tall the candle is
      m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aCorner; attribute vec3 aOff; attribute vec3 aSize; varying float vTop;").replace("#include <begin_vertex>", `vec3 hs = aSize * 0.5; vec3 rr = min(vec3(${rad.toFixed(3)}), hs); vec3 transformed = aCorner * (hs - rr) + aOff * rr; vTop = clamp(transformed.y / max(aSize.y, 0.001) + 0.5, 0.0, 1.0);`);
        // lit from within towards the close of the light, with a bright rim, so a candle reads as glass rather than plastic
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vTop;").replace("#include <tonemapping_fragment>", "float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2); gl_FragColor.rgb = gl_FragColor.rgb * mix(0.5, 1.08, vTop) + diffuseColor.rgb * (rim * 0.85 + 0.16 * vTop * vTop);\n#include <tonemapping_fragment>"); };
      const im = new THREE.InstancedMesh(g, m, MAX); im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.setColorAt(0, UP); im.count = 0; this.s.add(im); return [im, size] as const;
    };
    [this.bodies, this.sizeB] = mk(0.05, 2, 0.16); [this.wicks, this.sizeW] = mk(0.02, 1, 0.5);
    this.grid = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(90 * 3), 3)), new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.075 })); this.grid.frustumCulled = false; this.s.add(this.grid);
    const cv = document.createElement("canvas"); cv.width = cv.height = 64; const x = cv.getContext("2d")!, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(0.25, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6, fog: false })); this.glow.scale.setScalar(1.8); this.s.add(this.glow);
    this.price = new THREE.Mesh(this.box, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55, fog: false })); this.s.add(this.price);
    const div = (c: string) => { const d = document.createElement("div"); d.className = c; over.appendChild(d); return d; };
    for (let i = 0; i < 9; i++) this.ticks.push(div("ax")); for (let i = 0; i < 7; i++) this.times.push(div("ax tm")); this.tag = div("ptag"); this.tip = div("ctip"); this.tip.hidden = true;
    this.input();
  }

  resize(w: number, h: number, safe: Safe) {
    this.safe = safe; if (w !== this.W || h !== this.H) { this.W = w; this.H = h; this.r.setSize(w, h, false); }
    const phone = w < 760; this.home = phone ? { yaw: 0.62, pitch: 0.17, count: 44 } : { yaw: 0.4, pitch: 0.17, count: Math.round(Math.min(120, Math.max(70, w / 13))) };
    if (!this.intro) { this.to.count = this.home.count; if (this.is3d) { this.to.yaw = this.home.yaw; this.to.pitch = this.home.pitch; } Object.assign(this.now, { count: this.home.count, yaw: this.to.yaw, pitch: this.to.pitch }); }
    this.wake();
  }
  private hgt = 9; private home = { yaw: 0.4, pitch: 0.17, count: 90 }; private is3d = true;
  view(three: boolean) { this.is3d = three; this.to.yaw = three ? this.home.yaw : 0; this.to.pitch = three ? this.home.pitch : 0; this.to.dyaw = this.to.dpitch = 0; this.wake(); }
  live() { this.to.end = 0; this.to.count = this.home.count; this.onPan?.(false); this.wake(); }
  /** Bring a moment into view. */
  focus(t: number) { const i = this.at(t), from = this.bars.length - 1 - this.to.end; if (i > from || i < from - this.to.count * 0.85) this.to.end = Math.max(0, this.bars.length - 1 - i - Math.round(this.to.count * 0.35)); this.onPan?.(this.to.end > 0); this.wake(); }

  data(bars: Bar[], sec: number, fresh: boolean) {
    this.bars = bars; this.sec = sec; this.idx = new Map(bars.map((b, i) => [b.time, i])); const c = bars[bars.length - 1]?.close ?? 0;
    if (fresh) { this.to.end = this.now.end = 0; this.now.span = 0; this.now.close = c; this.intro = this.calm ? 1 : performance.now(); for (const k of [...this.items.keys()]) this.drop(k, true); this.order = 0; this.hover = -1; this.tip.hidden = true; this.onPan?.(false); if (this.air) this.air.fed = 0; }
    this.wake();
  }
  /** What the machine draws. New items are drawn in one after the other. */
  draw(list: Draw[]) {
    const keep = new Set(list.map((d) => d.id)), t = performance.now(); for (const k of this.items.keys()) if (!keep.has(k)) this.drop(k);
    if (this.order < t) this.order = t + (this.items.size ? 0 : 900);
    for (const d of list) { const old = this.items.get(d.id); if (old && !old.dead) { old.d = d; continue; } if (old) this.drop(d.id, true); this.items.set(d.id, this.make(d, this.calm ? 0 : this.order)); this.order += 260; }
    this.wake();
  }
  private mat(c: string, o: number, both = false) { const k = `${c}${o}${both}`; let m = this.mats.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, side: both ? THREE.DoubleSide : THREE.FrontSide, fog: false }); this.mats.set(k, m); } return m; }
  private make(d: Draw, born: number): Item {
    const g = new THREE.Group(), add = (m: THREE.Material) => { const x = new THREE.Mesh(this.box, m); x.frustumCulled = false; g.add(x); return x; }, parts: THREE.Mesh[] = [];
    if (d.kind === "line") parts.push(add(this.mat(INK, 1)), add(this.mat(INK, 0.1)));
    if (d.kind === "shelf") parts.push(add(this.mat(INK, 0.55)), add(this.mat(INK, 0.07)));
    if (d.kind === "mark") parts.push(add(this.mat(INK, 1)));
    if (d.kind === "zone") parts.push(add(this.mat("#dfe6f2", 0.13)), add(this.mat("#ff2f55", 0.17)), add(this.mat("#ffffff", 0.95)), add(this.mat("#f1f4f8", 1)), add(this.mat("#ff6b85", 1)));
    this.s.add(g); const it: Item = { d, g, born, dead: 0, parts };
    const n = d.kind === "zone" ? 0 : 1; if (n) { it.label = document.createElement("div"); it.label.className = `dl ${d.kind}`; this.over.appendChild(it.label); }
    if (d.kind === "zone") { it.label = document.createElement("div"); it.label.className = "dl zone"; it.label.innerHTML = "<i></i><i></i><i></i>"; this.over.appendChild(it.label); }
    return it;
  }
  private drop(k: string, hard = false) { const it = this.items.get(k); if (!it) return; it.label?.remove(); this.s.remove(it.g); this.items.delete(k); void hard; }

  private at(t: number) { const i = this.idx.get(t); if (i != null) return i; const b = this.bars; if (!b.length) return 0; if (t <= b[0].time) return 0; let l = 0, r = b.length - 1; while (l < r) { const m = (l + r + 1) >> 1; if (b[m].time <= t) l = m; else r = m - 1; } return l === b.length - 1 ? l + Math.min(6, (t - b[l].time) / this.sec) : l; }
  private x = (i: number) => (i - (this.bars.length - 1 - this.now.end)) * STEP;
  private y = (p: number) => ((p - this.now.mid) / (this.now.span || 1)) * this.hgt;
  private v = new THREE.Vector3();
  private px(x: number, y: number, z: number): [number, number] { this.v.set(x, y, z).project(this.cam); return [(this.v.x * 0.5 + 0.5) * this.W, (-this.v.y * 0.5 + 0.5) * this.H]; }

  wake() { this.still = 0; if (!this.raf && !document.hidden) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); } }
  private frame = (t: number) => {
    this.raf = 0; const dt = Math.min(50, t - this.last || 16); this.last = t; const a0 = performance.now(), moving = this.step(t, dt); this.r.render(this.s, this.cam); this.stats.frames++; this.stats.ms += performance.now() - a0;
    // a weak phone gets fewer pixels instead of stutter
    if (++this.seen > 20) { this.slow = this.slow * 0.92 + dt * 0.08; if (this.slow > 24 && this.dpr > 1 && this.seen > 60) { this.dpr = Math.max(1, this.dpr - 0.25); this.r.setPixelRatio(this.dpr); this.r.setSize(this.W, this.H, false); this.seen = 0; this.slow = 16; } }
    this.still = moving ? 0 : this.still + 1; if (this.still < 4) this.raf = requestAnimationFrame(this.frame);
  };

  private step(t: number, dt: number): boolean {
    const n = this.now, o = this.to, b = this.bars, k = this.calm ? 1 : 1 - Math.exp(-dt / (this.air ? 1500 : 140)); let mv = !!this.air && !this.calm;
    const go = (key: "yaw" | "pitch" | "count" | "end" | "dyaw" | "dpitch", eps: number) => { const d = o[key] - n[key]; if (Math.abs(d) > eps) { n[key] += d * k; mv = true; } else n[key] = o[key]; };
    go("yaw", 1e-4); go("pitch", 1e-4); go("count", 0.01); go("end", 0.002); go("dyaw", 1e-4); go("dpitch", 1e-4);
    if (!b.length) return false; const L = b.length - 1, lb = b[L], eps = (n.span || 1) * 2e-4;
    if (Math.abs(lb.close - n.close) > eps) { n.close += (lb.close - n.close) * (this.calm ? 1 : 1 - Math.exp(-dt / 110)); mv = true; } else n.close = lb.close;
    const e = L - n.end, i0 = Math.max(0, Math.floor(e - n.count)), i1 = Math.min(L, Math.ceil(e)); let hi = -Infinity, lo = Infinity, vol = 0;
    for (let i = i0; i <= i1; i++) { hi = Math.max(hi, b[i].high); lo = Math.min(lo, b[i].low); vol = Math.max(vol, b[i].volume); }
    for (const it of this.items.values()) if (it.d.kind === "zone" && this.at(it.d.t) <= e) { const far = (hi - lo) * 0.3; for (const p of [it.d.stop, it.d.target]) if (p != null) { hi = Math.max(hi, Math.min(p, hi + far)); lo = Math.min(lo, Math.max(p, lo - far)); } }
    const mid = (hi + lo) / 2, span = Math.max((hi - lo) * 1.08, mid * 1e-5);
    if (!n.span) { n.mid = mid; n.span = span; } else { if (Math.abs(span - n.span) > span * 1e-3 || Math.abs(mid - n.mid) > span * 1e-3) mv = true; const q = this.calm ? 1 : 1 - Math.exp(-dt / 180); n.mid += (mid - n.mid) * q; n.span += (span - n.span) * q; }

    // candles
    const M = this.bodies.instanceMatrix.array as Float32Array, MW = this.wicks.instanceMatrix.array as Float32Array, sb = this.sizeB.array as Float32Array, sw = this.sizeW.array as Float32Array, since = this.calm ? 1e9 : t - this.intro; let c = 0;
    const put = (m: Float32Array, j: number, x: number, y: number, z: number) => { const q = j * 16; m.fill(0, q, q + 16); m[q] = m[q + 5] = m[q + 10] = m[q + 15] = 1; m[q + 12] = x; m[q + 13] = y; m[q + 14] = z; };
    for (let i = Math.max(0, i1 - MAX + 1, i0 - 2); i <= i1; i++, c++) {
      const q = b[i], live = i === L, cl = live ? n.close : q.close, h = live ? Math.max(q.high, cl) : q.high, l = live ? Math.min(q.low, cl) : q.low, g = ease((since - (i - i0) * (520 / Math.max(1, i1 - i0))) / 620), up = cl >= q.open; if (g < 1) mv = true;
      const x = this.x(i), y0 = this.y(q.open), y1 = this.y(cl), z = (0.16 + 1.5 * Math.pow(vol ? q.volume / vol : 0.3, 0.8)) * g, base = -this.hgt / 2;
      put(M, c, x, base + ((y0 + y1) / 2 - base) * g, z / 2); sb[c * 3] = 0.21; sb[c * 3 + 1] = Math.max(0.03, Math.abs(y1 - y0) * g); sb[c * 3 + 2] = z;
      put(MW, c, x, base + ((this.y(h) + this.y(l)) / 2 - base) * g, z / 2); sw[c * 3] = 0.045; sw[c * 3 + 1] = Math.max(0.03, (this.y(h) - this.y(l)) * g); sw[c * 3 + 2] = 0.045;
      this.bodies.setColorAt(c, up ? UP : DOWN); this.wicks.setColorAt(c, up ? UP : DOWN);
    }
    this.bodies.count = this.wicks.count = c; for (const m of [this.bodies, this.wicks]) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; } this.sizeB.needsUpdate = this.sizeW.needsUpdate = true;

    // camera: fit the chart into the free part of the screen, whatever its shape
    const right = STEP * 4.5, x0 = -n.count * STEP, yaw = n.yaw + n.dyaw, pit = n.pitch + n.dpitch, cx = (x0 + right) / 2, dir = this.v.set(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)).clone();
    const sw0 = Math.max(80, this.W - this.safe.l - this.safe.r), sh0 = Math.max(80, this.H - this.safe.t - this.safe.b); this.cam.aspect = this.W / this.H; this.cam.clearViewOffset(); let a = 6, z = 160, box = [0, 0, 0, 0];
    const test = (d: number) => { this.cam.position.set(cx + dir.x * d, dir.y * d, dir.z * d); this.cam.lookAt(cx, 0, 0); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); let l = 1e9, r = -1e9, tp = 1e9, bt = -1e9; for (const px of [x0, right]) for (const py of [-this.hgt / 2, this.hgt / 2]) for (const pz of [0, 1.6]) { this.v.set(px, py, pz).applyMatrix4(this.cam.matrixWorldInverse); if (this.v.z > -1.5) return false; const [u, w] = this.px(px, py, pz); l = Math.min(l, u); r = Math.max(r, u); tp = Math.min(tp, w); bt = Math.max(bt, w); } box = [l, r, tp, bt]; return r - l <= sw0 && bt - tp <= sh0; };
    for (let q = 0; q < 13; q++) { const m = (a + z) / 2; if (test(m)) z = m; else a = m; } test(z);
    // the free space decides how tall the chart is, so it fills a phone and a wide screen alike
const fill = Math.min(1.3, Math.max(0.75, Math.min(sh0 / Math.max(1, box[3] - box[2]), (box[1] - box[0]) / sw0 < 0.97 ? ((box[1] - box[0]) / sw0) ** 1.5 : 9))), hg = Math.min(46, Math.max(4, this.hgt * fill)); if (Math.abs(hg / this.hgt - 1) > 0.012) { this.hgt += (hg - this.hgt) * (this.calm ? 1 : 0.4); mv = true; }
    this.cam.setViewOffset(this.W, this.H, (box[0] + box[1]) / 2 - (this.safe.l + sw0 / 2), (box[2] + box[3]) / 2 - (this.safe.t + sh0 / 2), this.W, this.H); this.cam.updateMatrixWorld();
    const f = this.s.fog as THREE.Fog; f.near = z * 0.95; f.far = z * 2.1;

    // live price
    const lx = this.x(L), ly = this.y(n.close), col = n.close >= lb.open ? UP : DOWN, on = n.end < 1; this.glow.visible = this.lamp.visible = on; this.glow.position.set(lx, ly, 1); this.glow.material.color.copy(col); this.lamp.position.set(lx + 0.6, ly, 2.2); this.lamp.color.copy(col);
    this.price.scale.set(right - x0, 0.016, 0.016); this.price.position.set(cx, ly, 0); this.price.visible = Math.abs(ly) < this.hgt * 0.56;

    if (this.air) this.onStage(t, dt, lx, ly, col);

    // grid and labels
    const G = this.grid.geometry.attributes.position.array as Float32Array; let gi = 0; const seg = (ax: number, ay: number, bx: number, by: number) => { if (gi < 88 * 3) { G.set([ax, ay, -0.02, bx, by, -0.02], gi); gi += 6; } }, taken: [number, number, number, number][] = [];
    const place = (d: HTMLElement, x: number, y: number, w: number, h: number, ax: number, force = false) => { const r: [number, number, number, number] = [x - w * ax, y - h / 2, x + w * (1 - ax), y + h / 2]; const bad = !force && (r[0] < 4 || r[2] > this.W - 4 || r[1] < this.safe.t - 26 || r[3] > this.H - this.safe.b + 26 || taken.some((q) => q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1])); d.style.opacity = bad ? "0" : "1"; if (!bad) { taken.push(r); d.style.transform = `translate3d(${r[0].toFixed(1)}px,${r[1].toFixed(1)}px,0)`; } return !bad; };
    const cw = 7.4, pt = this.px(right, ly, 0); this.tag.textContent = this.fmt(n.close); this.tag.dataset.up = n.close >= lb.open ? "1" : "0"; if (this.price.visible) place(this.tag, Math.min(pt[0], this.W - 6 - this.tag.textContent.length * 8.2 - 18), pt[1], this.tag.textContent.length * 8.2 + 18, 26, 0, true); else this.tag.style.opacity = "0";
    const raw = n.span / 6, pow = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map((q) => q * pow).find((q) => q >= raw)!; let ti = 0;
    for (let p = Math.ceil((n.mid - n.span / 2 - this.shift) / st) * st + this.shift; p <= n.mid + n.span / 2 && ti < this.ticks.length; p += st) { const y = this.y(p); seg(x0, y, right, y); const d = this.ticks[ti++], q = this.px(right, y, 0); d.textContent = this.fmt(p); place(d, Math.min(q[0] + 6, this.W - 6 - d.textContent.length * cw), q[1], d.textContent.length * cw, 18, 0); }
    for (; ti < this.ticks.length; ti++) this.ticks[ti].style.opacity = "0";
    const every = [6, 12, 24, 48, 96].find((q) => n.count / q <= (this.W < 760 ? 3 : 6)) ?? 96; let mi = 0;
    for (let i = Math.ceil(i0 / every) * every; i <= i1 && mi < this.times.length; i += every) { const x = this.x(i); seg(x, -this.hgt / 2, x, this.hgt / 2); const d = this.times[mi++], q = this.px(x, -this.hgt / 2, 0), dt0 = new Date(b[i].time * 1000), tx = this.sec * every >= 86400 ? dt0.toLocaleDateString("en-GB", { month: "short", day: "numeric" }) : dt0.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); d.textContent = tx; place(d, q[0], q[1] + 16, tx.length * cw, 18, 0.5); }
    for (; mi < this.times.length; mi++) this.times[mi].style.opacity = "0";
    this.grid.geometry.setDrawRange(0, gi / 3); this.grid.geometry.attributes.position.needsUpdate = true;

    // the machine's own drawings, newest marks first so they win the room for labels
    for (const it of [...this.items.values()].reverse()) { const g = ease((t - it.born) / 850), d = it.d; if (t < it.born + 850 && !this.calm) mv = true; it.g.visible = g > 0; if (!g) { if (it.label) it.label.style.opacity = "0"; continue; }
      const bar = (m: THREE.Mesh, ax: number, ay: number, bx: number, by: number, th: number, z0 = 0, dz = th) => { const w = Math.hypot(bx - ax, by - ay); m.scale.set(Math.max(w, 0.001), th, dz); m.position.set((ax + bx) / 2, (ay + by) / 2, z0); m.rotation.z = Math.atan2(by - ay, bx - ax); };
      if (d.kind === "line") {
        const ia = this.at(d.a.t), ib = this.at(d.b.t) + 2.5, sl = (d.b.p - d.a.p) / Math.max(1, this.at(d.b.t) - ia), s0 = Math.max(ia, e - n.count), s1 = Math.min(ib, e + 4.5), P = (i: number) => d.a.p + sl * (i - ia), en = s0 + (s1 - s0) * g; if (s1 <= s0) { it.g.visible = false; it.label!.style.opacity = "0"; continue; }
        bar(it.parts[0], this.x(s0), this.y(P(s0)), this.x(en), this.y(P(en)), 0.05, 0.85); bar(it.parts[1], this.x(s0), this.y(P(s0)), this.x(en), this.y(P(en)), 0.012, 0.85, 1.7);
        const q = this.px(this.x(s0 + (en - s0) * 0.12), this.y(P(s0 + (en - s0) * 0.12)), 0.85); it.label!.textContent = d.label; place(it.label!, q[0], q[1] - 14, d.label.length * this.lw + 6, 16, 0);
      } else if (d.kind === "shelf") {
        const y = this.y(d.p); if (Math.abs(y) > this.hgt * 0.54) { it.g.visible = false; it.label!.style.opacity = "0"; continue; } const en = right + (x0 - right) * g;
        bar(it.parts[0], en, y, right, y, 0.014, 0); bar(it.parts[1], en, y, right, y, 0.01, 0.8, 1.6); const q = this.px(right - 0.1, y, 0), tx = d.label; it.label!.textContent = tx; place(it.label!, q[0] - 4, q[1] - 11, tx.length * this.lw + 4, 16, 1);
      } else if (d.kind === "mark") {
        const i = this.at(d.t); if (i < e - n.count || i > e + 1) { it.g.visible = false; it.label!.style.opacity = "0"; continue; } const q0 = b[Math.min(L, Math.floor(i))], y = this.y(d.side > 0 ? q0.low : q0.high) - d.side * 0.42, m = it.parts[0]; m.position.set(this.x(i), y - d.side * (1 - g) * 1.2, 0.5); m.scale.setScalar(0.19 * g); m.rotation.set(0.7, t < it.born + 850 ? g * 6.28 + 0.78 : 0.78, 0.6);
        const q = this.px(this.x(i), y - d.side * 0.3, 0.5); it.label!.textContent = d.label; place(it.label!, q[0], q[1] + d.side * 9, d.label.length * this.lw + 6, 16, 0.5);
      } else {
        const a1 = Math.max(this.at(d.t), e - n.count), b1 = right, ax = this.x(a1), bx = ax + (b1 - ax) * g, lim = (p: number) => Math.max(-this.hgt * 0.53, Math.min(this.hgt * 0.53, this.y(p))), ye = lim(d.entry), ys = lim(d.stop), yt = d.target == null ? null : lim(d.target); if (a1 > e + 1) { it.g.visible = false; it.label!.style.opacity = "0"; continue; }
        const vol3 = (m: THREE.Mesh, y0: number, y1: number) => { m.scale.set(Math.max(0.001, bx - ax), Math.max(0.001, Math.abs(y1 - y0)), 0.01); m.position.set((ax + bx) / 2, (y0 + y1) / 2, -0.12); };
        const inside = (p: number) => Math.abs(this.y(p)) < this.hgt * 0.53;
        it.parts[0].visible = yt != null; it.parts[3].visible = d.target != null && inside(d.target); it.parts[4].visible = inside(d.stop); if (yt != null) { vol3(it.parts[0], ye, yt); bar(it.parts[3], ax, yt, bx, yt, 0.035); } vol3(it.parts[1], ye, ys); bar(it.parts[2], ax, ye, bx, ye, 0.045); bar(it.parts[4], ax, ys, bx, ys, 0.035);
        it.label!.style.opacity = "1"; const ls = it.label!.children; ([["Entry", d.entry, ye], ["SL", d.stop, ys], ["TP", d.target, yt]] as [string, number | null, number | null][]).forEach(([nm, p, y], j) => { const h = ls[j] as HTMLElement; if (p == null || y == null) { h.style.opacity = "0"; return; } const tx = `${nm} ${this.fmt(p)}${inside(p) ? "" : p > d.entry ? " ↑" : " ↓"}`; h.textContent = tx; const q = this.px(Math.min(ax + 0.1, bx), y, 0); place(h, Math.max(q[0], this.safe.l + 2), q[1] + (y >= ye ? -12 : 12), tx.length * 7 + 14, 20, 0); });
      }
    }
    return mv;
  }

  private input() {
    const p = new Map<number, { x: number; y: number }>(); let sx = 0, sy = 0, e0 = 0, c0 = 0, d0 = 0, y0 = 0, p0 = 0, moved = false; const el = this.canvas, on = (n: string, f: (e: never) => void, o?: AddEventListenerOptions) => { el.addEventListener(n, f as never, o); this.clear.push(() => el.removeEventListener(n, f as never)); };
    const pxBar = () => Math.max(3, (this.W - this.safe.l - this.safe.r) / this.to.count), lim = () => { this.to.count = Math.max(18, Math.min(240, this.bars.length - 2, this.to.count)); this.to.end = Math.max(0, Math.min(this.bars.length - this.to.count - 1, this.to.end)); this.onPan?.(this.to.end > 2); this.wake(); };
    const gap = () => { const [a, b] = [...p.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    on("pointerdown", (e: PointerEvent) => { el.setPointerCapture(e.pointerId); p.set(e.pointerId, { x: e.clientX, y: e.clientY }); sx = e.clientX; sy = e.clientY; e0 = this.to.end; c0 = this.to.count; y0 = this.to.dyaw; p0 = this.to.dpitch; moved = false; if (p.size === 2) d0 = gap(); });
    on("pointermove", (e: PointerEvent) => {
      if (!p.has(e.pointerId)) { if (e.pointerType === "mouse") this.point(e.clientX, e.clientY); return; } p.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (p.size === 2) { this.to.count = c0 * (d0 / Math.max(20, gap())); moved = true; return lim(); }
      const dx = e.clientX - sx, dy = e.clientY - sy; if (!moved && Math.hypot(dx, dy) < 6) return; moved = true; this.tip.hidden = true; this.to.end = e0 + dx / pxBar();
      if (this.is3d) { this.to.dpitch = Math.max(-0.12, Math.min(0.5, p0 + dy * 0.0016)); if (e.shiftKey) { this.to.end = e0; this.to.dyaw = Math.max(-0.9, Math.min(0.6, y0 - dx * 0.003)); } } lim();
    });
    const up = (e: PointerEvent) => { p.delete(e.pointerId); if (!moved && e.type === "pointerup") this.point(e.clientX, e.clientY, true); else { const q = [...p.values()][0]; if (q) { sx = q.x; sy = q.y; e0 = this.to.end; } this.to.dpitch = 0; this.wake(); } };
    on("pointerup", up as never); on("pointercancel", up as never); on("pointerleave", (() => { if (!p.size) { this.tip.hidden = true; } }) as never);
    on("wheel", (e: WheelEvent) => { e.preventDefault(); if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) this.to.end += -e.deltaX / pxBar(); else this.to.count *= Math.exp(e.deltaY * 0.0014); lim(); }, { passive: false }); on("dblclick", (() => this.live()) as never);
    const vis = () => { if (!document.hidden) this.wake(); }; document.addEventListener("visibilitychange", vis); this.clear.push(() => document.removeEventListener("visibilitychange", vis));
  }
  /** Values of the candle under the pointer. */
  private point(cx: number, cy: number, tap = false) {
    const r = this.canvas.getBoundingClientRect(), mx = cx - r.left, my = cy - r.top, L = this.bars.length - 1, e = L - this.now.end; let best = -1, bd = 26;
    for (let i = Math.max(0, Math.floor(e - this.now.count)); i <= Math.min(L, Math.ceil(e)); i++) { const q = this.bars[i], a = this.px(this.x(i), this.y(q.high), 0.4), z = this.px(this.x(i), this.y(q.low), 0.4), d = Math.abs(a[0] - mx); if (my > Math.min(a[1], z[1]) - 60 && my < Math.max(a[1], z[1]) + 60 && d < bd) { bd = d; best = i; } }
    if (best < 0 || (tap && best === this.hover && !this.tip.hidden)) { this.tip.hidden = true; this.hover = -1; return; } this.hover = best; const q = this.bars[best], a = this.px(this.x(best), this.y(q.high), 0.4), rows = [["Open", q.open], ["High", q.high], ["Low", q.low], ["Close", q.close]] as [string, number][];
    this.tip.replaceChildren(...[["", new Date(q.time * 1000).toLocaleString("en-GB", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })], ...rows.map(([n, v]) => [n, this.fmt(v)])].map(([n, v]) => { const d = document.createElement("div"), s = document.createElement("span"), w = document.createElement("b"); s.textContent = n; w.textContent = v; d.append(s, w); return d; }));
    this.tip.hidden = false; const w = this.tip.offsetWidth, h = this.tip.offsetHeight; this.tip.style.transform = `translate3d(${Math.max(8, Math.min(this.W - w - 8, a[0] + (a[0] > this.W / 2 ? -w - 16 : 16)))}px,${Math.max(this.safe.t, Math.min(this.H - this.safe.b - h, a[1] - h / 2))}px,0)`;
  }
  info() { return { calls: this.r.info.render.calls, tris: this.r.info.render.triangles, dpr: this.dpr, ...this.stats, running: !!this.raf }; }
  dispose() { cancelAnimationFrame(this.raf); this.clear.forEach((f) => f()); for (const k of [...this.items.keys()]) this.drop(k, true); this.over.replaceChildren(); this.r.dispose(); }
}
