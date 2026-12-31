"use client";
import { useEffect, useRef } from "react";
import * as T from "three";

/** The Coach's liquid sphere (Dec 31, Ádám: "ne agy legyen … ilyen gömb, ami liquid, így mozog"). Made in code. Sellers' red comes from the left, buyers' green from the right, gold where they meet.
 *  The border between them follows the price: near the bottom of the band the red flows over, near the top the green (lean). A new message sends a wave through it. The numbers that fly in are the Coach's own current prices and levels. */
const NOISE = `
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
float gn(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}`;
const STREAMS = 420, TAIL = 22;
export default function Gomb({ words, pulse, lean = 0 }: { words: string[]; pulse: string; lean?: number }) {
  const box = useRef<HTMLDivElement>(null), tags = useRef<HTMLDivElement>(null), beat = useRef(0), said = useRef(words), side = useRef(lean); said.current = words; side.current = lean;
  useEffect(() => { if (pulse) beat.current = 1; }, [pulse]);
  useEffect(() => {
    const el = box.current!, still = matchMedia("(prefers-reduced-motion: reduce)").matches; let r: T.WebGLRenderer; try { r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); } catch { return; }
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.setClearColor(0, 0); el.prepend(r.domElement);
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 40), u = { t: { value: 0 }, beat: { value: 0 }, px: { value: 1 }, lean: { value: 0 } }, body = new T.Group(); sc.add(body);
    // a skin of evenly spaced dots that moves like liquid: slow swells, folds, and a ring running out from every place where a comet of data breaks in
    const NH = 6, hits = { value: Array.from({ length: NH }, () => new T.Vector4(0, 1, 0, 9)) }, uni = { ...u, hit: hits }, D0: number[] = [], rows = 170; for (let i = 0; i < rows; i++) { const la = ((i + 0.5) / rows) * Math.PI, m = Math.max(6, Math.round(Math.sin(la) * rows * 2)); for (let j = 0; j < m; j++) { const lo = (j / m) * 2 * Math.PI; D0.push(Math.sin(la) * Math.cos(lo), Math.cos(la), Math.sin(la) * Math.sin(lo)); } }
    const orb = new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(D0, 3)), new T.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `${NOISE} uniform float t,beat,lean,px;uniform vec4 hit[${NH}];varying vec4 c;varying float lit;
        float ring;vec3 skin(vec3 p){float a=gn(p*1.25+vec3(0.,t*.2,t*.1)),f=gn(p*2.1+vec3(t*.14,-t*.12,a*2.)),h=a*.34+(.5-abs(f)*2.2)*.13;ring=0.;
          for(int i=0;i<${NH};i++){float g=hit[i].w,d=acos(clamp(dot(p,hit[i].xyz),-1.,1.)),fade=exp(-g*1.1)*step(0.,g);float w=exp(-pow((d-g*1.05)/.16,2.))*fade;h+=w*.2-exp(-pow(d/.26,2.))*exp(-g*3.2)*step(0.,g)*.34;ring+=w+exp(-pow(d/.3,2.))*exp(-g*4.)*step(0.,g)*1.4;}
          float w=sin(acos(clamp(p.y,-1.,1.))*10.-(1.-beat)*16.)*beat*(1.-beat)*.2;vec3 s=vec3(gn(p*1.6+3.+t*.1),gn(p*1.6+11.-t*.09),gn(p*1.6+23.+t*.08))*.17;return p*(1.+h+w)+s-p*dot(s,p);}
        void main(){vec3 p=position,q=normalize(abs(p.y)<.9?cross(p,vec3(0.,1.,0.)):cross(p,vec3(1.,0.,0.))),r=cross(p,q);float e=.02;vec3 b=skin(normalize(p+q*e)),d=skin(normalize(p+r*e)),a=skin(p);vec3 n=normalize(normalMatrix*normalize(cross(b-a,d-a)));if(dot(cross(b-a,d-a),p)<0.)n=-n;
          vec4 m=modelViewMatrix*vec4(a,1.);gl_Position=projectionMatrix*m;float edge=pow(1.-abs(n.z),2.2),front=smoothstep(-.5,.7,n.z),s=a.x*.95+gn(a*1.3+t*.08)*.7+lean*.45;
          vec3 red=vec3(1.,.34,.31),grn=vec3(.16,.92,.60),gold=vec3(1.,.76,.36),k=mix(mix(red,grn,smoothstep(-.1,.1,s)),gold,1.-smoothstep(.02,.42,abs(s)));
          k=mix(k,vec3(1.,.95,.84),clamp(ring*.55+edge*.28+beat*.2,0.,.85));float al=.12+.34*front+.62*edge+ring*.8+beat*.2;c=vec4(k,min(1.,al));gl_PointSize=px*(1.35+1.15*edge+.5*front+1.6*min(1.,ring))*(4.2/-m.z);}`,
      fragmentShader: `varying vec4 c;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.16,d));}` })); orb.frustumCulled = false; orb.renderOrder = 2; body.add(orb);
    // comets: straight in from outside, through the skin; when one touches it, a ring starts there
    const CT = 90, CP: number[] = []; for (let i = 0; i < NH; i++) for (let j = 0; j < CT; j++) CP.push(i, j / CT, Math.sin(i * 77 + j * 13.7) * 0.5);
    const from = { value: Array.from({ length: NH }, () => new T.Vector4(0, 1, 0, 0)) }, comet = new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(CP, 3)), new T.ShaderMaterial({ uniforms: { ...u, from }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `uniform vec4 from[${NH}];uniform float px;varying vec4 c;void main(){vec4 f=from[int(position.x+.5)];float R=mix(4.6,-.1,f.w)+position.y*position.y*1.5;vec3 q=normalize(cross(f.xyz,vec3(.2,1.,.1)));vec3 p=f.xyz*R+q*position.z*.05*position.y;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
        vec3 k=f.x<0.?vec3(1.,.38,.34):vec3(.2,.92,.62);float head=1.-position.y;c=vec4(mix(k,vec3(1.,.96,.88),head*head*.7),head*head*smoothstep(0.,.12,f.w)*(1.-smoothstep(.86,1.,f.w))*smoothstep(.05,.5,R));gl_PointSize=px*(1.+4.*head*head)*(4.2/-m.z);}`,
      fragmentShader: `varying vec4 c;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.08,d));}` })); comet.frustumCulled = false; comet.renderOrder = 4; sc.add(comet);
    const inv = new T.Quaternion(), dir = new T.Vector3(), LAP = 6.6, HIT = 0.62, hsh = (x: number) => { const y = Math.sin(x * 127.1) * 43758.5453; return y - Math.floor(y); };
    const swim = (t: number) => { inv.copy(body.quaternion).invert(); for (let i = 0; i < NH; i++) { const x = t / LAP + i / NH, n = Math.floor(x), ph = x - n, s = (n + i) % 2 ? 1 : -1, y = (hsh(n * 3.1 + i) - 0.5) * 1.5, z = 0.15 + hsh(n * 5.7 + i) * 0.75; dir.set(s, y, z).normalize(); from.value[i].set(dir.x, dir.y, dir.z, Math.pow(Math.min(1, ph / 0.8), 1.35)); const hitAt = HIT; dir.applyQuaternion(inv); hits.value[i].set(dir.x, dir.y, dir.z, ph > hitAt ? (ph - hitAt) * LAP : -1); } };
    // streams: each starts far out, circles in and ends in the sphere
    const rnd = (i: number) => { const x = Math.sin(i * 91.17) * 43758.5; return x - Math.floor(x); }, S: number[] = [], K: number[] = []; for (let i = 0; i < STREAMS; i++) for (let j = 0; j < TAIL; j++) { S.push(rnd(i), rnd(i + 999), rnd(i + 5555)); K.push(j / TAIL); }
    const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.Float32BufferAttribute(S, 3)); sg.setAttribute("k", new T.Float32BufferAttribute(K, 1));
    const flow = new T.Points(sg, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute float k;uniform float t,px;varying vec4 c;void main(){float ph=fract(t*(.035+.03*position.z)+position.x*7.)-k*.075;float s=position.x<.5?-1.:1.;
        float e=clamp(ph,0.,1.),R=mix(4.4,.35,pow(e,.75)),a=(position.y-.5)*2.4+(1.-e)*s*1.5+(s<0.?3.14159:0.),y=(position.z-.5)*3.4*(1.-e*e)+.1;vec3 p=vec3(cos(a)*R,y,sin(a)*R*.8);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
        vec3 side=s<0.?vec3(.95,.44,.42):vec3(.24,.86,.59);c=vec4(mix(side,vec3(1.,.8,.5),smoothstep(.45,.95,e)),(1.-k)*(1.-k)*smoothstep(0.,.18,ph)*(1.-smoothstep(.93,1.,e))*.85);gl_PointSize=px*(3.6-2.6*k)*(4.2/-m.z);}`,
      fragmentShader: `varying vec4 c;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.1,d));}` })); flow.frustumCulled = false; flow.renderOrder = 3; sc.add(flow);
    const D: number[] = []; for (let i = 0; i < 700; i++) { const a = rnd(i + 31) * 6.283, z = rnd(i + 77) * 2 - 1, q = Math.sqrt(1 - z * z), R = 6 + rnd(i + 7) * 7; D.push(Math.cos(a) * q * R, z * R * 0.7, Math.sin(a) * q * R - 3); }
    const dust = new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(D, 3)), new T.PointsMaterial({ color: 0xc9bfa8, size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0.4, depthWrite: false })); sc.add(dust);
    let W = 1, H = 1, drag = 0, spin = 0, tilt = 0.06, vel = 0, seen = true, raf = 0, last = 0, lx = 0;
    const fit = () => { W = el.clientWidth || 1; H = el.clientHeight || 1; r.setSize(W, H, false); cam.aspect = W / H; const far = Math.max(5.1, 4.6 / Math.min(1, cam.aspect)); cam.position.set(0, 0.25, far); cam.lookAt(0, 0.02, 0); cam.updateProjectionMatrix(); u.px.value = Math.min(devicePixelRatio, 1.75) * Math.max(0.8, H / 560) * (far / 5.1); if (still) draw(0); };
    const v = new T.Vector3(), chips = [...tags.current!.children] as HTMLElement[], turn = chips.map(() => -1);
    const tag = (t: number) => chips.forEach((c, i) => { const n = said.current.length, x = t * 0.05 + i / chips.length, ph = x % 1, no = Math.floor(x); if (!n) { c.style.opacity = "0"; return; } if (turn[i] !== no) { turn[i] = no; c.textContent = said.current[(no * chips.length + i) % n]; }
      const s = i % 2 ? 1 : -1, e = ph, R = 2.55 - 2.1 * Math.pow(e, 1.5), a = (1 - e) * 0.5 * s, y = ((i * 0.37) % 1 - 0.5) * 2.5 * (1 - e * e) + 0.1; v.set(s * Math.cos(a) * R * Math.min(1, cam.aspect * 0.95), y, Math.sin(a) * R * 0.5 + 0.5).project(cam);
      c.style.transform = `translate(-50%,-50%) translate(${((v.x + 1) / 2) * W}px,${((1 - v.y) / 2) * H}px) scale(${1 - 0.45 * e})`; c.style.opacity = String(Math.min(1, ph * 7) * Math.min(1, Math.max(0, (0.86 - ph) * 6))); c.className = s < 0 ? "dn" : "up"; });
    const draw = (now: number) => { const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (!still) u.t.value += dt; else u.t.value = 14; beat.current = Math.max(0, beat.current - dt * 0.42); u.beat.value = beat.current; u.lean.value += (side.current - u.lean.value) * Math.min(1, still ? 1 : dt * 0.8); swim(u.t.value);
      if (!drag) { spin += vel; vel *= 0.94; } body.rotation.set(tilt + Math.sin(u.t.value * 0.21) * 0.1, spin + Math.sin(u.t.value * 0.13) * 0.25, Math.sin(u.t.value * 0.17) * 0.08); dust.rotation.y = u.t.value * 0.012; r.render(sc, cam); tag(u.t.value); };
    const loop = (n: number) => { raf = 0; if (!seen || document.hidden) return; draw(n); raf = requestAnimationFrame(loop); }, wake = () => { if (!raf && !still) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    const ro = new ResizeObserver(fit), io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; if (seen) wake(); }); ro.observe(el); io.observe(el); document.addEventListener("visibilitychange", wake); fit(); wake();
    const down = (e: PointerEvent) => { drag = 1; lx = e.clientX; el.setPointerCapture(e.pointerId); }, move = (e: PointerEvent) => { if (!drag) return; vel = (e.clientX - lx) * 0.0016; spin += (e.clientX - lx) * 0.008; lx = e.clientX; if (still) draw(0); }, up = () => { drag = 0; };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", wake); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); sc.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); (m.material as T.Material | undefined)?.dispose?.(); }); r.dispose(); r.domElement.remove(); };
  }, []);
  return <div className="gomb" ref={box} role="img" aria-label="Folyékony, hullámzó gömb, amelybe az aktuális árak és szintek áramlanak"><div ref={tags} aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <span key={i} />)}</div></div>;
}
