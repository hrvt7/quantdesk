// Records the lines that never change at full quality (Kokoro 82M, fp32) and masters them; writes public/voice/<key>.ogg and index.json. Only missing ones are made.
// Run: npx tsx scripts/voice-lines.mts > lines.json && node scripts/voice.mjs lines.json   (needs kokoro-js and ffmpeg)
import { execFileSync } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { createRequire } from "node:module";
const lines = JSON.parse(fs.readFileSync(process.argv[2])), out = path.resolve("public/voice"), tmp = fs.mkdtempSync("/tmp/v-"), req = createRequire(path.join(process.env.KOKORO || process.cwd(), "x.js"));
const { KokoroTTS } = await import(pathToFileURL(req.resolve("kokoro-js")));
const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "fp32", device: "cpu" });
const CHAIN = "aresample=48000,highpass=f=70,equalizer=f=180:t=q:w=1:g=2,equalizer=f=3200:t=q:w=1.2:g=-1.5,equalizer=f=9000:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,loudnorm=I=-16:TP=-1.5:LRA=7";
const trim = (a) => { let i = 0, j = a.length; while (i < j && Math.abs(a[i]) < 0.003) i++; while (j > i && Math.abs(a[j - 1]) < 0.003) j--; return a.slice(Math.max(0, i - 480), Math.min(a.length, j + 960)); };
const want = {}; for (const l of lines) {
  const f = path.join(out, `${l.key}.ogg`);
  if (!fs.existsSync(f)) {
    const parts = []; for (const s of l.parts) { const a = await tts.generate(s.text, { voice: l.voice, speed: l.speed }); parts.push(trim(a.audio), new Float32Array(Math.round(24000 * s.pause))); } parts.pop();
    const n = parts.reduce((q, x) => q + x.length, 0), all = new Float32Array(n); let at = 0; for (const x of parts) { all.set(x, at); at += x.length; }
    const raw = path.join(tmp, "a.raw"); fs.writeFileSync(raw, Buffer.from(all.buffer)); execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "f32le", "-ar", "24000", "-ac", "1", "-i", raw, "-af", CHAIN, "-ar", "48000", "-c:a", "libopus", "-b:a", "56k", f]);
  }
  want[l.key] = 1; console.log(Object.keys(want).length, "/", lines.length);
}
for (const f of fs.readdirSync(out)) if (f.endsWith(".ogg") && !want[f.slice(0, -4)]) fs.unlinkSync(path.join(out, f));
fs.writeFileSync(path.join(out, "index.json"), JSON.stringify(Object.keys(want)));
