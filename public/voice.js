// Text to speech inside the browser (Kokoro 82M, Apache-2.0): no server, no fee. Runs in its own thread so the chart stays smooth.
// Full precision wherever the computer keeps up with it (graphics card, or several processor threads); the small version only as a last resort.
import { KokoroTTS } from "https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js";
const ID = "onnx-community/Kokoro-82M-v1.0-ONNX", VOICE = "af_heart";
const load = (device, dtype) => KokoroTTS.from_pretrained(ID, { device, dtype, progress_callback: (p) => { if (p.status === "progress" && p.total > 1e6) postMessage({ kind: "load", pct: Math.round(p.progress) }); } });
/** Seconds of work for one second of speech; the first sentence only warms up. */
const pace = async (m) => { await m.generate("One moment.", { voice: VOICE }); const t = performance.now(), a = await m.generate("Gold is trading a little higher, and I am waiting for the candle to close.", { voice: VOICE }); return (performance.now() - t) / 1000 / (a.audio.length / a.sampling_rate); };
let how = "";
const model = (async () => {
  const gpu = navigator.gpu && (await navigator.gpu.requestAdapter().catch(() => null));
  if (gpu) try { const m = await load("webgpu", "fp32"), p = await pace(m); how = `webgpu fp32 ${p.toFixed(2)}`; if (p < 0.9) return m; } catch { /* fall back to the processor */ }
  if (self.crossOriginIsolated && navigator.hardwareConcurrency >= 4) try { const m = await load("wasm", "fp32"), p = await pace(m); how = `wasm fp32 ${p.toFixed(2)}`; if (p < 0.9) return m; } catch { /* too little memory */ }
  const m = await load("wasm", "q8"), p = await pace(m); how = `wasm q8 ${p.toFixed(2)}, after ${how || "nothing"}`; if (p > 1.1) throw new Error(`too slow: ${how}`); return m;   // slower than speech: only the recordings are played
})();
model.then(() => { console.warn(`voice: ${how}`); postMessage({ kind: "ready", how }); }, (e) => { console.warn(`voice: ${e}`); postMessage({ kind: "fail", why: String(e).slice(0, 200) }); });
onmessage = async ({ data }) => { try { const a = await (await model).generate(data.text, { voice: data.voice, speed: data.speed }); const pcm = a.audio; postMessage({ kind: "sound", id: data.id, pcm, rate: a.sampling_rate }, [pcm.buffer]); } catch (e) { postMessage({ kind: "sound", id: data.id, pcm: null, why: String(e).slice(0, 200) }); } };
