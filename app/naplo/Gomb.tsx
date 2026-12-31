"use client";
import { useEffect, useRef } from "react";
import * as T from "three";

/** The Coach's liquid sphere (Dec 31, Ádám: "ne agy legyen … ilyen gömb, ami liquid, így mozog"). Made in code. Sellers' red comes from the left, buyers' green from the right, gold where they meet.
 *  The border between them follows the price: near the bottom of the band the red flows over, near the top the green (lean). A new message sends a wave through it. */
const NOISE = `
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return -1.+2.*fract((p.xxy+p.yxx)*p.zyx);}
float gn(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}`;
/** fine: the full-screen picture (Dec 31, Ádám: "sokkal magasabb felbontású, 4K minimum"): the drawing is at least 3840 pixels wide on a computer and the phone's own full sharpness elsewhere, and the body is made of two and a half times as many, finer dots. If the machine cannot keep it smooth, the sharpness steps down by itself. */
export default function Gomb({ pulse, lean = 0, fine = false }: { pulse: string; lean?: number; fine?: boolean }) {
  const box = useRef<HTMLDivElement>(null), beat = useRef(0), side = useRef(lean); side.current = lean;
  useEffect(() => { if (pulse) beat.current = 1; }, [pulse]);
  useEffect(() => {
    const el = box.current!, still = matchMedia("(prefers-reduced-motion: reduce)").matches; let r: T.WebGLRenderer; try { r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }); } catch { return; }
    r.setClearColor(0, 0); el.prepend(r.domElement);
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 40), u = { t: { value: 0 }, beat: { value: 0 }, px: { value: 1 }, lean: { value: 0 }, fin: { value: 1 } }, body = new T.Group(); sc.add(body);
    // a skin of evenly spaced dots that moves like liquid: slow swells, folds, and a ring running out from every place where a comet of data breaks in
    const NH = 5, hits = { value: Array.from({ length: NH }, () => new T.Vector4(0, 1, 0, 9)) }, hue = { value: Array.from({ length: NH }, () => 0) }, uni = { ...u, hit: hits, hue }, D0: number[] = [], rows = fine ? 220 : 138, GR = fine ? 260 : 170, OUT = fine ? 9000 : 5200; for (let i = 0; i < rows; i++) { const la = ((i + 0.5) / rows) * Math.PI, m = Math.max(6, Math.round(Math.sin(la) * rows * 2)); for (let j = 0; j < m; j++) { const lo = (j / m) * 2 * Math.PI; D0.push(Math.sin(la) * Math.cos(lo), Math.cos(la), Math.sin(la) * Math.sin(lo)); } }
    // one body of dots: kind 0 is the skin, kind 1 flies in along a stream and lands on the skin itself, kind 2 leaves the skin and drifts off on every side
    const rnd = (i: number) => { const x = Math.sin(i * 91.17) * 43758.5; return x - Math.floor(x); }, K: number[] = []; for (let i = 0; i < D0.length / 3; i++) K.push(0, 0, 0, 0);
    for (let i = 0; i < NH; i++) for (let j = 0; j < GR; j++) { D0.push(0, 1, 0); K.push(1, i, Math.pow(j / GR, 1.25), rnd(i * 191 + j * 3 + 5)); }
    for (let i = 0; i < OUT; i++) { const z = rnd(i + 501) * 2 - 1, a = rnd(i + 9001) * 6.2832, q = Math.sqrt(1 - z * z); D0.push(Math.cos(a) * q, z, Math.sin(a) * q); K.push(2, 0, rnd(i + 17), rnd(i + 4242)); }
    const orb = new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(D0, 3)).setAttribute("kind", new T.Float32BufferAttribute(K, 4)), new T.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `${NOISE} attribute vec4 kind;uniform float t,beat,lean,px,fin;uniform vec4 hit[${NH}];uniform float hue[${NH}];varying vec4 c;
        float ring,tint;
        // a landing pushes the skin in softly from the very first moment, the wave leaves the same point, and everything dies away without an edge
        vec3 skin(vec3 p){float a=gn(p*1.2+vec3(0.,t*.17,t*.09)),f=gn(p*1.9+vec3(t*.12,-t*.1,a*1.6)),h=a*.36+(.5-sqrt(f*f*4.84+.012))*.12;ring=0.;tint=0.;float add=0.;
          for(int i=0;i<${NH};i++){float g=hit[i].w;if(g<=0.||g>4.6)continue;vec3 e=p-hit[i].xyz;float d=length(e)*1.08,rise=1.-exp(-g*6.5),die=exp(-g*1.25),front=g*.95,x=(d-front)/(.24+.1*g),w=exp(-x*x)*die*(1.-exp(-g*3.2)),back=exp(-pow((d-front+.42+.1*g)/(.26+.1*g),2.))*die*(1.-exp(-g*2.)),dent=exp(-d*d*9.)*rise*exp(-g*2.1);
            add+=w*.2-back*.1-dent*.34;float lit=w*.9+dent*1.1;ring+=lit;tint+=lit*hue[i];}
          float bw=sin(length(p-vec3(1.,0.,0.))*7.-(1.-beat)*14.)*beat*(1.-beat)*.16;vec3 s=vec3(sin(p.y*2.3+t*.33),sin(p.z*2.1-t*.29),sin(p.x*2.2+t*.27))*.06;return p*(1.+h+add+bw)+s-p*dot(s,p);}
        const vec3 RED=vec3(1.,.34,.31),GRN=vec3(.16,.92,.60),GOLD=vec3(1.,.76,.36);
        vec3 tone(vec3 a){float s=a.x*.95+gn(a*1.3+t*.08)*.7+lean*.45;return mix(mix(RED,GRN,smoothstep(-.1,.1,s)),GOLD,1.-smoothstep(.02,.42,abs(s)));}
        void put(vec3 a,vec3 k,float al,float size){vec4 m=modelViewMatrix*vec4(a,1.);gl_Position=projectionMatrix*m;c=vec4(k,clamp(al,0.,1.));gl_PointSize=px*size*fin*(4.2/-m.z);}
        void main(){vec3 p=position;
          if(kind.x>1.5){float L=fract(t*(.09+.09*kind.w)+kind.z),arm=smoothstep(-.05,.4,gn(p*2.3+vec3(0.,t*.07,0.))),up=pow(L,1.2)*(.3+.5*kind.w+1.5*arm*kind.w);vec3 a=skin(p),w=vec3(gn(p*1.4+t*.11),gn(p*1.4+9.+t*.1),gn(p*1.4+19.-t*.1));float r=ring;vec3 k=tone(a);k=mix(k,tint>0.?vec3(.12,1.,.58):vec3(1.,.27,.24),clamp(abs(tint)*1.3,0.,.9));
            put(a+(p+w*1.6)*up,k,(1.-L)*(1.-L)*smoothstep(0.,.05,L)*(.8+.8*arm+min(1.,r)),2.3+1.4*kind.w+.7*arm+min(1.,r));return;}
          if(kind.x>.5){int n=int(kind.y+.5);vec4 q=hit[0];float hu=hue[0];for(int i=1;i<${NH};i++)if(i==n){q=hit[i];hu=hue[i];}
            float g=q.w-kind.z*1.25,far=max(0.,-g),ran=max(0.,g);vec3 e=normalize(cross(q.xyz,vec3(.2,1.,.1))),f=cross(q.xyz,e);float an=kind.w*6.2832+kind.z*40.;
            vec3 on=normalize(q.xyz+(e*cos(an)+f*sin(an))*ran*(.35+.5*kind.w)),a=skin(on);   // landed grains run out over the skin with the wave
            vec3 way=normalize(q.xyz+(e*.55+f*.3)*far*far*.16*sign(hu));a+=way*(far*1.05+far*far*.32)+(e*cos(an)+f*sin(an))*far*.035;
            float head=1.-kind.z,al=(.25+.75*head*head)*(1.-smoothstep(1.5,2.3,far))*exp(-ran*2.4);put(a,mix(hu>0.?GRN:RED,vec3(1.),pow(head,14.)*.35),al*1.25,1.7+4.*pow(head,5.));return;}
          vec3 q=normalize(abs(p.y)<.9?cross(p,vec3(0.,1.,0.)):cross(p,vec3(1.,0.,0.))),r=cross(p,q);float e=.02;vec3 b=skin(normalize(p+q*e)),d=skin(normalize(p+r*e)),a=skin(p);vec3 n=normalize(normalMatrix*normalize(cross(b-a,d-a)));if(dot(cross(b-a,d-a),p)<0.)n=-n;
          float edge=pow(1.-abs(n.z),2.2),front=smoothstep(-.5,.7,n.z);vec3 k=tone(a);
          k=mix(k,tint>0.?vec3(.12,1.,.58):vec3(1.,.27,.24),clamp(abs(tint)*1.3,0.,.95));k=mix(k,vec3(1.,.95,.84),clamp(edge*.24+beat*.2,0.,.6));
          put(a,k,min(1.,.12+.34*front+.62*edge+ring*.8+beat*.2)*1.12,1.6+1.3*edge+.55*front+1.5*min(1.,ring));}`,
      fragmentShader: `varying vec4 c;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.16,d));}` })); orb.frustumCulled = false; orb.renderOrder = 2; body.add(orb);
    const inv = new T.Quaternion(), dir = new T.Vector3(), LAP = 8, HIT = 0.42, FAST = 1.75 /* the whole clock runs this much faster than real seconds (Ádám: it looked like slow motion) */, hsh = (x: number) => { const y = Math.sin(x * 127.1) * 43758.5453; return y - Math.floor(y); };
    /** hit.w: seconds since the first grain of stream i touched the skin, negative while it is on its way. The wave and the grain read the same clock. */
    const swim = (t: number) => { inv.copy(body.quaternion).invert(); for (let i = 0; i < NH; i++) { const x = t / LAP + i / NH, n = Math.floor(x), s = (n * NH + i) % 2 ? 1 : -1; dir.set(s, (hsh(n * 3.1 + i) - 0.5) * 2.2, 0.1 + hsh(n * 5.7 + i) * 0.35).normalize().applyQuaternion(inv); hue.value[i] = s; hits.value[i].set(dir.x, dir.y, dir.z, (x - n - HIT) * LAP); } };
    const D: number[] = []; for (let i = 0; i < 700; i++) { const a = rnd(i + 31) * 6.283, z = rnd(i + 77) * 2 - 1, q = Math.sqrt(1 - z * z), R = 6 + rnd(i + 7) * 7; D.push(Math.cos(a) * q * R, z * R * 0.7, Math.sin(a) * q * R - 3); }
    const dust = new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(D, 3)), new T.PointsMaterial({ color: 0xc9bfa8, size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0.4, depthWrite: false })); sc.add(dust);
    let W = 1, H = 1, drag = 0, spin = 0, tilt = 0.06, vel = 0, seen = true, raf = 0, last = 0, lx = 0, pace = 0.0167, slow = 0.0167, count = 0, cut = 0, dpr = 1; u.fin.value = fine ? 0.66 : 1;
    /** How many drawn pixels to one screen pixel: full screen on a computer at least 3840 across, never more than four to one; on a touch screen its own sharpness. Each step the machine could not keep smooth takes a quarter off. */
    const sharp = () => Math.max(1, (fine ? (matchMedia("(pointer:fine)").matches ? Math.min(4, Math.max(devicePixelRatio, 3840 / W)) : Math.min(devicePixelRatio, 3)) : Math.min(devicePixelRatio, 2.5)) - cut * 0.25);
    const fit = () => { W = el.clientWidth || 1; H = el.clientHeight || 1; dpr = sharp(); r.setPixelRatio(dpr); r.setSize(W, H, false); cam.aspect = W / H; const far = Math.max(5.9, 5.9 / Math.min(1, cam.aspect)); cam.position.set(0, 0.25, far); cam.lookAt(0, 0.02, 0); cam.updateProjectionMatrix(); u.px.value = dpr * Math.max(0.8, H / 560) * (far / 5.1); if (still) draw(0); };
    const draw = (now: number) => { const raw = Math.min(0.1, (now - last) / 1000 || 0); last = now; pace += (raw - pace) * 0.12; const dt = still ? 0 : pace;   // an even step: one late frame does not make the motion jump
      if (!still && raw > 0) { slow += (raw - slow) * 0.03; if (slow > 0.021 && ++count > 90 && dpr > 1) { cut++; count = 0; fit(); } } if (!still) u.t.value += dt * FAST; else u.t.value = 14; beat.current = Math.max(0, beat.current - dt * 0.42 * FAST); u.beat.value = beat.current; u.lean.value += (side.current - u.lean.value) * Math.min(1, still ? 1 : dt * 0.8); swim(u.t.value);
      if (!drag) { spin += vel; vel *= 0.94; } body.rotation.set(tilt + Math.sin(u.t.value * 0.21) * 0.1, spin + Math.sin(u.t.value * 0.13) * 0.25, Math.sin(u.t.value * 0.17) * 0.08); dust.rotation.y = u.t.value * 0.012; r.render(sc, cam); };
    const loop = (n: number) => { raf = 0; if (!seen || document.hidden) return; draw(n); raf = requestAnimationFrame(loop); }, wake = () => { if (!raf && !still) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    const ro = new ResizeObserver(fit), io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; if (seen) wake(); }); ro.observe(el); io.observe(el); document.addEventListener("visibilitychange", wake); fit(); wake();
    const down = (e: PointerEvent) => { drag = 1; lx = e.clientX; el.setPointerCapture(e.pointerId); }, move = (e: PointerEvent) => { if (!drag) return; vel = (e.clientX - lx) * 0.0016; spin += (e.clientX - lx) * 0.008; lx = e.clientX; if (still) draw(0); }, up = () => { drag = 0; };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", wake); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); sc.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); (m.material as T.Material | undefined)?.dispose?.(); }); r.dispose(); r.domElement.remove(); };
  }, [fine]);
  return <div className="gomb" ref={box} role="img" aria-label="Folyékony, hullámzó gömb: balról piros, jobbról zöld csíkok csapódnak bele" />;
}
