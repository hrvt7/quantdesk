"use client";
import { useEffect, useRef } from "react";
import * as T from "three";

/** The Coach's holographic brain (Dec 31, Ádám: "egy ilyen agy … a tengelyek körül lassan foroghat, … adatok áramlanának bele"). Made in code. Sellers' data comes from the left in red, buyers' from the right in green, like the page behind it, and turns gold inside.
 *  The numbers that fly in are the Coach's own current prices and levels. */
const NOISE = `
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
float gn(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}
// where a point of a unit sphere lies on the brain; w: height of the fold, 0 in a groove and 1 on a ridge. part: 0 left, 1 right half, 2 cerebellum, 3 stem
vec4 brain(vec3 d,float part){
  if(part<1.5){float s=part<.5?-1.:1.;vec3 p=d*vec3(.66,.8,1.12);
    p.x=s*p.x>0.?p.x:p.x*.12;p.x+=s*.05;                                   // flat inner side, the long gap between the halves
    if(p.y<0.)p.y*=.62;p.y+=.14*(1.-p.z*p.z)-.02*p.z;                      // flat below, arched above
    float tl=exp(-pow((p.z-.28)/.42,2.))*exp(-pow((d.y+.55)/.35,2.))*max(0.,s*d.x);p+=vec3(s*.16,-.2,.1)*tl;   // temporal lobe
    p.xy*=1.-.16*smoothstep(.45,1.15,p.z);
    vec3 q=p*3.1+vec3(s*7.,0.,0.);q+=.55*vec3(gn(q*.8+3.),gn(q*.8+17.),gn(q*.8+31.));
    float a=abs(gn(q)),b=abs(gn(q*1.9+9.));float r=smoothstep(.0,.17,a)*(.45+.55*smoothstep(.0,.13,b));
    return vec4(p*(1.+.1*(r-.6)),r);}
  if(part<2.5){vec3 p=d*vec3(.5,.27,.36);float r=.5+.5*sin(p.y*62.+3.*gn(p*4.));p*=1.+.05*r;return vec4(p+vec3(0.,-.5,-.72),.25+.6*r);}
  vec3 p=vec3(d.x*.15,-.62+d.y*.42,-.36+d.z*.15-d.y*.1);return vec4(p,.45);
}`;
const N = 21000, STREAMS = 420, TAIL = 22;
export default function Agy({ words, pulse }: { words: string[]; pulse: string }) {
  const box = useRef<HTMLDivElement>(null), tags = useRef<HTMLDivElement>(null), beat = useRef(0), said = useRef(words); said.current = words;
  useEffect(() => { if (pulse) beat.current = 1; }, [pulse]);
  useEffect(() => {
    const el = box.current!, still = matchMedia("(prefers-reduced-motion: reduce)").matches; let r: T.WebGLRenderer; try { r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); } catch { return; }
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.setClearColor(0, 0); el.prepend(r.domElement);
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 40), u = { t: { value: 0 }, beat: { value: 0 }, px: { value: 1 } }, body = new T.Group(); sc.add(body);
    const fib = (n: number, part: number, out: number[], pt: number[]) => { for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * 2.399963; out.push(Math.cos(a) * q, y, Math.sin(a) * q); pt.push(part); } }, P: number[] = [], A: number[] = [];
    fib(N, 0, P, A); fib(N, 1, P, A); fib(4200, 2, P, A); fib(900, 3, P, A);
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("part", new T.Float32BufferAttribute(A, 1));
    const dots = new T.Points(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `${NOISE} attribute float part;uniform float t,beat,px;varying vec4 c;void main(){vec4 b=brain(position,part);vec4 m=modelViewMatrix*vec4(b.xyz,1.);gl_Position=projectionMatrix*m;
        vec3 n=normalize(normalMatrix*normalize(b.xyz*vec3(1.6,1.4,.8)));float rim=pow(1.-abs(n.z),2.),scan=exp(-pow((b.y-(mod(t*.22,2.6)-1.3))/.05,2.)),fire=pow(max(0.,gn(b.xyz*2.2+vec3(0.,t*.35,t*.2))),1.4)*2.6;
        vec3 gold=vec3(.89,.66,.33),hot=vec3(1.,.93,.78),side=b.x<0.?vec3(.95,.42,.38):vec3(.24,.86,.59);
        vec3 k=mix(gold*.5,hot,b.w*b.w*.5);k=mix(k,side,smoothstep(.12,.6,abs(b.x))*.6);k+=hot*(fire*b.w*.5+scan*.5+beat*b.w*.7)+gold*rim*.35;
        c=vec4(k,(.1+.95*b.w*b.w)*(1.+.3*rim));gl_PointSize=px*(1.2+1.75*b.w+fire*.8)*(4.2/-m.z);}`,
      fragmentShader: `varying vec4 c;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.12,d));}` }));
    body.add(dots); dots.frustumCulled = false; dots.renderOrder = 2;
    // the same shape, unseen: it hides the far side, so the folds stay readable
    for (const part of [0, 1, 2]) { const m = new T.Mesh(new T.SphereGeometry(1, 96, 64), new T.ShaderMaterial({ colorWrite: false, uniforms: u, vertexShader: `${NOISE} void main(){vec4 b=brain(normalize(position),${part}.);gl_Position=projectionMatrix*modelViewMatrix*vec4(b.xyz*.965,1.);}`, fragmentShader: `void main(){gl_FragColor=vec4(0.);}` })); m.frustumCulled = false; m.renderOrder = 1; body.add(m); }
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
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", wake); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); sc.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); (m.material as T.Material | undefined)?.dispose?.(); }); r.dispose(); r.domElement.remove(); };
  }, []);
  return <div className="agy" ref={box} role="img" aria-label="Lassan forgó holografikus agy, amelybe az aktuális árak és szintek áramlanak"><div ref={tags} aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <span key={i} />)}</div></div>;
}
