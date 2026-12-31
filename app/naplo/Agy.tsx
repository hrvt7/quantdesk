"use client";
import { useEffect, useRef } from "react";
import * as T from "three";

/** The Coach's holographic brain (Dec 31, Ádám: "egy ilyen agy … a tengelyek körül lassan foroghat, … adatok áramlanának bele"). Made in code. Sellers' data comes from the left in red, buyers' from the right in green, like the page behind it, and turns gold inside.
 *  The numbers that fly in are the Coach's own current prices and levels. */
const NOISE = `
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
float gn(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}`;
const STREAMS = 420, TAIL = 22, V = 10242, F = 20480;
type Part = { pos: Float32Array; nor: Float32Array; deep: Float32Array; idx: Uint32Array };
/** The two halves are a real human cortex (fsaverage5, the averaged surface that FreeSurfer distributes; public/agy.bin: positions, depth of the folds, triangles). */
function cortex(buf: ArrayBuffer): Part[] {
  const size = V * 6 + V + F * 6; return [0, 1].map((h) => { const o = h * size, q = new Int16Array(buf.slice(o, o + V * 6)), d = new Uint8Array(buf, o + V * 6, V), idx = Uint32Array.from(new Uint16Array(buf.slice(o + V * 7, o + size))), pos = Float32Array.from(q, (x) => (x / 32000) * 1.12);
    for (let i = 0; i < V; i++) pos[i * 3 + 1] += 0.1; return { pos, idx, deep: Float32Array.from(d, (x) => x / 255), nor: normals(pos, idx) }; });
}
function normals(p: Float32Array, idx: Uint32Array) {
  const n = new Float32Array(p.length); for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [a, b, c]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; } }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n;
}
/** Cerebellum (fine sideways leaves, a notch in the middle) and brain stem, shaped here: the cortex model has none. */
function under(): Part[] {
  const make = (nu: number, nv: number, f: (u: number, v: number) => [number, number, number, number]): Part => { const pos: number[] = [], deep: number[] = [], idx: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, z, d] = f(i / nu, j / nv); pos.push(x, y, z); deep.push(d); if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } } const P = Float32Array.from(pos), I = Uint32Array.from(idx); return { pos: P, deep: Float32Array.from(deep), idx: I, nor: normals(P, I) }; };
  const cb = make(150, 150, (u, v) => { const a = u * 2 * Math.PI, t = v * Math.PI, x = Math.sin(t) * Math.cos(a), y = Math.cos(t), z = Math.sin(t) * Math.sin(a), leaf = Math.pow(0.5 + 0.5 * Math.cos((y * 1.15 + 0.18 * x * x + 0.1 * z) * 40), 0.7), notch = 1 - 0.16 * Math.exp(-((x / 0.13) ** 2)) * (z < 0.2 ? 1 : 0), r = notch * (0.965 + 0.035 * leaf); return [x * 0.6 * r, -0.53 + y * 0.27 * r * (1 - 0.12 * x * x), -0.6 + z * 0.33 * r, 1 - leaf * 0.85]; });
  const st = make(40, 40, (u, v) => { const a = u * 2 * Math.PI, w = v < 0.3 ? 0.13 + 0.035 * Math.sin((v / 0.3) * Math.PI) : 0.13 - 0.05 * ((v - 0.3) / 0.7); return [Math.cos(a) * w, -0.32 - v * 0.72, -0.2 - v * 0.2 + Math.sin(a) * w * 0.9, 0.45]; });
  return [cb, st];
}
/** n dots spread evenly over the surface: positions, normals, fold depth. */
function sow(m: Part, n: number, out: { p: number[]; n: number[]; d: number[] }) {
  const T0 = m.idx.length / 3, sum = new Float64Array(T0); let s = 0; const at = (i: number, k: number) => m.pos[m.idx[i] * 3 + k];
  for (let i = 0; i < T0; i++) { const u = [0, 1, 2].map((k) => at(i * 3 + 1, k) - at(i * 3, k)), v = [0, 1, 2].map((k) => at(i * 3 + 2, k) - at(i * 3, k)); s += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); sum[i] = s; }
  for (let i = 0, t = 0; i < n; i++) { const g = ((i + 0.5) / n) * s; while (t < T0 - 1 && sum[t] < g) t++; let a = (i * 0.7548776662) % 1, b = (i * 0.5698402910) % 1; if (a + b > 1) { a = 1 - a; b = 1 - b; } const c = 1 - a - b, [x, y, z] = [m.idx[t * 3], m.idx[t * 3 + 1], m.idx[t * 3 + 2]];
    for (let k = 0; k < 3; k++) { out.p.push(m.pos[x * 3 + k] * a + m.pos[y * 3 + k] * b + m.pos[z * 3 + k] * c); out.n.push(m.nor[x * 3 + k] * a + m.nor[y * 3 + k] * b + m.nor[z * 3 + k] * c); } out.d.push(m.deep[x] * a + m.deep[y] * b + m.deep[z] * c); }
}
export default function Agy({ words, pulse }: { words: string[]; pulse: string }) {
  const box = useRef<HTMLDivElement>(null), tags = useRef<HTMLDivElement>(null), beat = useRef(0), said = useRef(words); said.current = words;
  useEffect(() => { if (pulse) beat.current = 1; }, [pulse]);
  useEffect(() => {
    const el = box.current!, still = matchMedia("(prefers-reduced-motion: reduce)").matches; let r: T.WebGLRenderer; try { r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); } catch { return; }
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.setClearColor(0, 0); el.prepend(r.domElement);
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 40), u = { t: { value: 0 }, beat: { value: 0 }, px: { value: 1 } }, body = new T.Group(); sc.add(body);
    let gone = false; const grow = (parts: Part[]) => {
      if (gone) return; const o = { p: [] as number[], n: [] as number[], d: [] as number[] }; parts.forEach((m, i) => sow(m, [46000, 46000, 17000, 2200][i], o));
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(o.p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(o.n, 3)); g.setAttribute("deep", new T.Float32BufferAttribute(o.d, 1));
      // light from the upper left of the viewer, a glowing edge, dark grooves: the folds read as real folds
      const LIT = `vec3 n=normalize(normalMatrix*normal);float up=1.-deep,crown=smoothstep(.25,.85,up),key=max(0.,dot(n,normalize(vec3(-.45,.75,.6)))),fill=max(0.,dot(n,normalize(vec3(.8,-.1,.5))));float rim=pow(1.-clamp(n.z,0.,1.),2.6);
        vec3 gold=vec3(.89,.66,.33),hot=vec3(1.,.93,.78),side=position.x<0.?vec3(.95,.42,.38):vec3(.24,.86,.59);vec3 k=mix(gold,side,smoothstep(.1,.62,abs(position.x))*.62);`;
      const dots = new T.Points(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
        vertexShader: `${NOISE} attribute float deep;uniform float t,beat,px;varying vec4 c;void main(){vec4 m=modelViewMatrix*vec4(position+normal*.004,1.);gl_Position=projectionMatrix*m;${LIT}
          float scan=exp(-pow((position.y-(mod(t*.22,2.6)-1.3))/.045,2.)),fire=pow(max(0.,gn(position*2.4+vec3(0.,t*.35,t*.2))),1.4)*2.4,l=(.3+1.25*key+.45*fill)*(.1+.9*crown);
          k=k*l+hot*(pow(key,3.)*crown*.55+fire*crown*.45+scan*.4*(.3+crown)+beat*crown*.6)+k*rim*.9;c=vec4(k,(n.z>-.05?1.:0.)*(.16+.84*crown));gl_PointSize=px*(1.5+1.05*crown+fire*.8)*(4.2/-m.z);}`,
        fragmentShader: `varying vec4 c;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.15,d));}` })); dots.frustumCulled = false; dots.renderOrder = 2; body.add(dots);
      // the skin under the dots: faint, but it hides the far side and gives the folds body
      for (const m of parts) { const q = new T.BufferGeometry(); q.setAttribute("position", new T.BufferAttribute(m.pos, 3)); q.setAttribute("normal", new T.BufferAttribute(m.nor, 3)); q.setAttribute("deep", new T.BufferAttribute(m.deep, 1)); q.setIndex(new T.BufferAttribute(m.idx, 1));
        const h = new T.Mesh(q, new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: `attribute float deep;varying vec3 c;void main(){${LIT}c=k*((.02+.2*key+.05*fill)*(.1+.9*crown)+rim*.13);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}` })); h.frustumCulled = false; h.renderOrder = 1; body.add(h); }
      beat.current = 1; if (still) draw(0);
    };
    fetch("/agy.bin").then((x) => (x.ok ? x.arrayBuffer() : Promise.reject(new Error(String(x.status))))).then((x) => grow([...cortex(x), ...under()])).catch(() => {});
    // streams: each starts far out, circles in and ends in the brain
    const rnd = (i: number) => { const x = Math.sin(i * 91.17) * 43758.5; return x - Math.floor(x); }, S: number[] = [], K: number[] = []; for (let i = 0; i < STREAMS; i++) for (let j = 0; j < TAIL; j++) { S.push(rnd(i), rnd(i + 999), rnd(i + 5555)); K.push(j / TAIL); }
    const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.Float32BufferAttribute(S, 3)); sg.setAttribute("k", new T.Float32BufferAttribute(K, 1));
    const flow = new T.Points(sg, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute float k;uniform float t,px;varying vec4 c;void main(){float ph=fract(t*(.035+.03*position.z)+position.x*7.)-k*.075;float s=position.x<.5?-1.:1.;
        float e=clamp(ph,0.,1.),R=mix(4.4,.35,pow(e,.75)),a=(position.y-.5)*2.4+(1.-e)*s*1.5+(s<0.?3.14159:0.),y=(position.z-.5)*3.4*(1.-e*e)+.1;vec3 p=vec3(cos(a)*R,y,sin(a)*R*.8);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
        vec3 side=s<0.?vec3(.95,.44,.42):vec3(.24,.86,.59);c=vec4(mix(side,vec3(1.,.8,.5),smoothstep(.45,.95,e)),(1.-k)*(1.-k)*smoothstep(0.,.18,ph)*(1.-smoothstep(.93,1.,e))*.85);gl_PointSize=px*(3.6-2.6*k)*(4.2/-m.z);}`,
      fragmentShader: `varying vec4 c;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.1,d));}` })); flow.frustumCulled = false; flow.renderOrder = 3; sc.add(flow);
    const D: number[] = []; for (let i = 0; i < 700; i++) { const a = rnd(i + 31) * 6.283, z = rnd(i + 77) * 2 - 1, q = Math.sqrt(1 - z * z), R = 6 + rnd(i + 7) * 7; D.push(Math.cos(a) * q * R, z * R * 0.7, Math.sin(a) * q * R - 3); }
    const dust = new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(D, 3)), new T.PointsMaterial({ color: 0xc9bfa8, size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0.4, depthWrite: false })); sc.add(dust);
    let W = 1, H = 1, drag = 0, spin = -0.62, tilt = 0.16, vel = 0, seen = true, raf = 0, last = 0, lx = 0;
    const fit = () => { W = el.clientWidth || 1; H = el.clientHeight || 1; r.setSize(W, H, false); cam.aspect = W / H; const far = Math.max(5.1, 4.6 / Math.min(1, cam.aspect)); cam.position.set(0, 0.25, far); cam.lookAt(0, 0.02, 0); cam.updateProjectionMatrix(); u.px.value = Math.min(devicePixelRatio, 1.75) * Math.max(0.8, H / 560) * (far / 5.1); if (still) draw(0); };
    const v = new T.Vector3(), chips = [...tags.current!.children] as HTMLElement[], turn = chips.map(() => -1);
    const tag = (t: number) => chips.forEach((c, i) => { const n = said.current.length, x = t * 0.05 + i / chips.length, ph = x % 1, no = Math.floor(x); if (!n) { c.style.opacity = "0"; return; } if (turn[i] !== no) { turn[i] = no; c.textContent = said.current[(no * chips.length + i) % n]; }
      const s = i % 2 ? 1 : -1, e = ph, R = 2.55 - 2.1 * Math.pow(e, 1.5), a = (1 - e) * 0.5 * s, y = ((i * 0.37) % 1 - 0.5) * 2.5 * (1 - e * e) + 0.1; v.set(s * Math.cos(a) * R * Math.min(1, cam.aspect * 0.95), y, Math.sin(a) * R * 0.5 + 0.5).project(cam);
      c.style.transform = `translate(-50%,-50%) translate(${((v.x + 1) / 2) * W}px,${((1 - v.y) / 2) * H}px) scale(${1 - 0.45 * e})`; c.style.opacity = String(Math.min(1, ph * 7) * Math.min(1, Math.max(0, (0.86 - ph) * 6))); c.className = s < 0 ? "dn" : "up"; });
    const draw = (now: number) => { const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (!still) u.t.value += dt; else u.t.value = 14; beat.current = Math.max(0, beat.current - dt * 0.7); u.beat.value = beat.current;
      if (!drag) { spin += dt * 0.16 + vel; vel *= 0.94; } body.rotation.set(tilt + Math.sin(u.t.value * 0.21) * 0.1, spin, Math.sin(u.t.value * 0.17) * 0.05); dust.rotation.y = u.t.value * 0.012; r.render(sc, cam); tag(u.t.value); };
    const loop = (n: number) => { raf = 0; if (!seen || document.hidden) return; draw(n); raf = requestAnimationFrame(loop); }, wake = () => { if (!raf && !still) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    const ro = new ResizeObserver(fit), io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; if (seen) wake(); }); ro.observe(el); io.observe(el); document.addEventListener("visibilitychange", wake); fit(); wake();
    const down = (e: PointerEvent) => { drag = 1; lx = e.clientX; el.setPointerCapture(e.pointerId); }, move = (e: PointerEvent) => { if (!drag) return; vel = (e.clientX - lx) * 0.0016; spin += (e.clientX - lx) * 0.008; lx = e.clientX; if (still) draw(0); }, up = () => { drag = 0; };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return () => { gone = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", wake); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); sc.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); (m.material as T.Material | undefined)?.dispose?.(); }); r.dispose(); r.domElement.remove(); };
  }, []);
  return <div className="agy" ref={box} role="img" aria-label="Lassan forgó holografikus agy, amelybe az aktuális árak és szintek áramlanak"><div ref={tags} aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <span key={i} />)}</div></div>;
}
