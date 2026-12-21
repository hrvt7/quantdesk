// API keys entered through the Telegram bot (/kulcs …) live in Supabase private.config; env variables win if set.
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabase";
const cache = new Map<string, string>();
export async function apiKey(name: "twelvedata" | "coinalyze"): Promise<string> {
  const env = name === "twelvedata" ? process.env.TWELVEDATA_API_KEY : process.env.COINALYZE_API_KEY;
  if (env) return env;
  if (cache.has(name)) return cache.get(name)!;
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  const { data } = await sb.rpc("get_api_key", { token: process.env.SCAN_TOKEN || "", name });
  const v = typeof data === "string" ? data : ""; if (v) cache.set(name, v); return v;
}
