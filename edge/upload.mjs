// Sends the built jobs into private.edge_code through a short-lived door: public.edge_code_put exists only while a deploy runs
// (created with a one-time word, dropped right after). node edge/upload.mjs <one-time word> [outDir] [job ...]
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
const [word, out = "/tmp/ef/out", ...only] = process.argv.slice(2), src = readFileSync("lib/supabase.ts", "utf8");
const url = src.match(/https:\/\/[a-z0-9]+\.supabase\.co/)[0], key = src.match(/sb_publishable_[A-Za-z0-9_]+/)[0];
const JOBS = only.length ? only : ["scalp", "coach", "elemzes", "figyelo", "watch", "ai2k", "scan", "trader"];
for (const name of JOBS) {
  const code = readFileSync(`${out}/${name}.cjs`, "utf8"), sha = createHash("sha256").update(code).digest("hex");
  const r = await fetch(`${url}/rest/v1/rpc/edge_code_put`, { method: "POST", headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ p_word: word, p_name: name, p_code: code, p_sha: sha }) });
  console.log(name, r.status, (await r.text()).slice(0, 120), sha.slice(0, 12));
}
