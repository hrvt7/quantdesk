// Builds the background jobs for Supabase Edge Functions: one CommonJS file per job from the same route code that runs on Vercel.
// node edge/build.mjs [outDir]   (esbuild must be installed: npm i --no-save esbuild)
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
export const JOBS = { scalp: "scalp", coach: "coach", elemzes: "elemzes", figyelo: "figyelo", watch: "watch", ai2k: "ai2k", scan: "scan", trader: "trader", gamma: "gamma", temak: "temak" };
const out = process.argv[2] || "/tmp/ef/out"; mkdirSync(out, { recursive: true });
for (const [name, dir] of Object.entries(JOBS)) {
  await build({ entryPoints: [`app/api/${dir}/route.ts`], bundle: true, format: "cjs", platform: "neutral", target: "es2022", minify: true, tsconfig: "tsconfig.json", external: ["@supabase/supabase-js", "@anthropic-ai/sdk", "node:*"], outfile: `${out}/${name}.cjs`, logLevel: "error" });
  const code = readFileSync(`${out}/${name}.cjs`); console.log(name, code.length, createHash("sha256").update(code).digest("hex").slice(0, 12));
}
