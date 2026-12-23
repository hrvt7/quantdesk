// Text to speech inside the browser (Kokoro 82M, Apache-2.0): no server, no fee. Runs in its own thread so the chart stays smooth.
import { KokoroTTS } from "https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js";
const ID = "onnx-community/Kokoro-82M-v1.0-ONNX", files = {};
const load = (device, dtype) => KokoroTTS.from_pretrained(ID, { device, dtype, progress_callback: (p) => { if (p.status === "progress" && p.total > 1e6) { files[p.file] = p.progress; postMessage({ kind: "load", pct: Math.round(p.progress) }); } } });
const model = (async () => { const gpu = navigator.gpu && (await navigator.gpu.requestAdapter().catch(() => null)); if (gpu) try { return await load("webgpu", "fp32"); } catch { /* fall back to the processor */ } return load("wasm", "q8"); })();
model.then(() => postMessage({ kind: "ready" }), (e) => postMessage({ kind: "fail", why: String(e).slice(0, 200) }));
onmessage = async ({ data }) => { try { const a = await (await model).generate(data.text, { voice: data.voice }); const pcm = a.audio; postMessage({ kind: "sound", id: data.id, pcm, rate: a.sampling_rate }, [pcm.buffer]); } catch (e) { postMessage({ kind: "sound", id: data.id, pcm: null, why: String(e).slice(0, 200) }); } };
