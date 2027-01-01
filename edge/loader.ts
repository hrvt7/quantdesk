// One small loader per background job (2027-01-01: moved off Vercel, whose Hobby plan ran out of Active CPU).
// The job's code is built from app/api/<job>/route.ts by edge/build.mjs and kept in private.edge_code; the loader
// reads it when it starts and looks for a newer build once a minute. Secrets never sit in this file: the scan token
// arrives in the x-scan-token header and is checked against the database before the job may use it.
import * as sbjs from "npm:@supabase/supabase-js@2.120.1";
import * as anth from "npm:@anthropic-ai/sdk@1.23.0";
import * as ncrypto from "node:crypto";
import { Buffer } from "node:buffer";

const NAME = "__NAME__";
const admin = sbjs.createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const over: Record<string, string> = {};
const env = new Proxy({} as Record<string, string | undefined>, { get: (_, k) => (typeof k === "string" ? over[k] ?? Deno.env.get(k) : undefined), set: (_, k, v) => { if (typeof k === "string") over[k] = String(v); return true; } });
const es = (m: object) => ({ ...m, __esModule: true }), mods: Record<string, unknown> = { "@supabase/supabase-js": es(sbjs), "@anthropic-ai/sdk": es(anth), "node:crypto": es(ncrypto) };
type Job = { GET?: (r: Request) => Promise<Response>; POST?: (r: Request) => Promise<Response> };
let job: Job | null = null, sha = "", looked = 0;
async function ready() {
  if (job && Date.now() - looked < 60000) return;
  const { data, error } = await admin.rpc("edge_code_get", { p_name: NAME, p_have: sha });
  if (error) { if (job) return; throw new Error(error.message); }
  looked = Date.now();
  if (data?.code) { const m = { exports: {} as Job }; new Function("require", "module", "exports", "process", "Buffer", data.code)((n: string) => { if (!(n in mods)) throw new Error(`no module ${n}`); return mods[n]; }, m, m.exports, { env }, Buffer); job = m.exports; sha = data.sha; }
  if (!job) throw new Error(`no code for ${NAME}`);
}
const known = new Set<string>();
Deno.serve(async (req: Request) => {
  try {
    const t = req.headers.get("x-scan-token");
    if (t && !known.has(t)) { const { data } = await admin.rpc("scan_ok", { token: t }); if (data === true) { known.add(t); over.SCAN_TOKEN = t; } }
    await ready();
    const h = req.method === "POST" ? job!.POST : job!.GET;
    return h ? await h(req) : new Response("method not allowed", { status: 405 });
  } catch (e) { console.error(NAME, e); return new Response(JSON.stringify({ error: String((e as Error)?.message ?? e) }), { status: 500, headers: { "content-type": "application/json" } }); }
});
