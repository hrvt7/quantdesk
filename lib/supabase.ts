import { createClient } from "@supabase/supabase-js";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://oqozdfzwddkagwmfheww.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_M05WpOrOgGyn971AzaMJWw_TXRbMKWt";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

export type System = { id: string; name: string; market: string; venue: string; kind: string; basis: string; state: string; cadence: string; rule: string; note: string; sort: number; last_run: string | null };
export type Test = { id: number; test: string; market: string; tf: string; run_date: string; verdict: string; detail: string };
export type Channel = { channel: string; signals: number; tp1_first: number | null; stop_first: number | null; r_per_signal: number | null; verdict: string; note: string; sort: number };
export type Signal = { id: number; ts: string; origin: "rule" | "telegram" | "pattern"; source_name: string; symbol: string; side: "buy" | "sell" | null; entry: number | null; stop: number | null; target: number | null; status: string; tested: boolean; note: string | null; timeframe?: string | null; pattern?: string | null; ai_decision?: string | null; ai_confidence?: number | null; ai_reason?: string | null; outcome?: string | null; result_r?: number | null; backtest?: { trades: number; mean_r: number; win_rate: number; p_vs_random: number } | null };
export type Position = { id: number; account: string; system_id: string; symbol: string; side: string; volume: number; entry: number; sl: number | null; tp: number | null; pnl: number | null; opened_at: string; updated_at: string };
export type Heartbeat = { id: string; last_seen: string; info: Record<string, unknown> };
export type Account = { id: string; name: string; broker: string; kind: string; currency: string; balance: number; equity: number; profit: number; margin_level: number | null; updated_at: string };
export type Trade = { id: string; account: string; symbol: string; side: string; volume: number; price: number; profit: number; ts: string; comment: string };
export type PaperTrade = { id: string; symbol: string; timeframe: string; side: string; qty: number; entry: number; stop: number; target: number; targets?: number[] | null; tp_hit?: number; remaining?: number; realized?: number; init_stop?: number | null; opened_at: string; closed_at: string | null; exit: number | null; pnl: number | null; r: number | null; status: string; exit_reason: string | null; confidence: number | null; reason: string | null };
export type PaperDecision = { id: number; ts: string; symbol: string; timeframe: string; action: string; confidence: number; reason: string; price: number };

export type Alert = { id: number; created_at: string; symbol: string; price: number; direction: "fölé" | "alá"; note: string | null; source: string; status: "aktív" | "kiváltva" | "törölve"; triggered_at: string | null; triggered_price: number | null };
