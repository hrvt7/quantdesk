"use client";
import { useEffect, useState } from "react";
import { CHART_INSTRUMENTS, loadBars } from "@/lib/market";
import { onTicks } from "@/lib/ticks";

type Row = { price?: number; chg?: number; spark?: number[] };

function Spark({ v, up }: { v?: number[]; up: boolean }) {
  if (!v || v.length < 2) return <svg className="spark" viewBox="0 0 60 20" aria-hidden />;
  const lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1;
  const d = v.map((x, i) => `${i ? "L" : "M"}${((i / (v.length - 1)) * 60).toFixed(1)},${(18 - ((x - lo) / r) * 16).toFixed(1)}`).join("");
  return <svg className="spark" viewBox="0 0 60 20" aria-hidden><path d={d} fill="none" stroke={up ? "#3ddc97" : "#ff5e57"} strokeWidth="1.3" /></svg>;
}

/** Live watchlist: price, 24h change and a 24-hour sparkline for every instrument. Click to load it in the main window. */
export default function Watchlist({ active, onPick }: { active: string; onPick: (k: string) => void }) {
  const [rows, setRows] = useState<Record<string, Row>>({});
  useEffect(() => {
    let stop = false;
    const crypto = CHART_INSTRUMENTS.filter((i) => !i.stock && !i.binance.startsWith("OKX:")), okx = CHART_INSTRUMENTS.filter((i) => i.binance.startsWith("OKX:")), stocks = CHART_INSTRUMENTS.filter((i) => i.stock);
    const tick = async () => {
      try {
        const q = encodeURIComponent(JSON.stringify(crypto.map((i) => i.binance)));
        const t = (await (await fetch(`https://data-api.binance.vision/api/v3/ticker/24hr?symbols=${q}`)).json()) as { symbol: string; lastPrice: string; priceChangePercent: string }[];
        if (!stop) setRows((r) => { const n = { ...r }; for (const x of t) { const k = crypto.find((i) => i.binance === x.symbol)!.key; n[k] = { ...n[k], price: +x.lastPrice, chg: +x.priceChangePercent }; } return n; });
      } catch { /* retry next tick */ }
      await Promise.all(okx.map(async (i) => {
        try {
          const j = (await (await fetch(`https://www.okx.com/api/v5/market/ticker?instId=${i.binance.slice(4)}`)).json()) as { data?: { last: string; open24h: string }[] };
          const x = j.data?.[0];
          if (x && !stop) setRows((r) => ({ ...r, [i.key]: { ...r[i.key], price: +x.last, chg: (+x.last / +x.open24h - 1) * 100 } }));
        } catch { /* retry */ }
      }));
    };
    const slow = async () => {
      await Promise.all(crypto.map(async (i) => {
        try {
          const k = (await (await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${i.binance}&interval=1h&limit=24`)).json()) as string[][];
          if (!stop) setRows((r) => ({ ...r, [i.key]: { ...r[i.key], spark: k.map((x) => +x[4]) } }));
        } catch { /* ignore */ }
      }));
      await Promise.all(okx.map(async (i) => {
        try {
          const b = await loadBars(i.binance, "1h", 24);
          if (!stop) setRows((r) => ({ ...r, [i.key]: { ...r[i.key], spark: b.map((x) => x.close) } }));
        } catch { /* ignore */ }
      }));
      await Promise.all(stocks.map(async (i) => {
        try {
          const [h, d] = await Promise.all([
            fetch(`/api/stock?symbol=${i.stock}&tf=1h&limit=24`).then((r) => r.json()) as Promise<{ close: number }[]>,
            fetch(`/api/stock?symbol=${i.stock}&tf=1d&limit=2`).then((r) => r.json()) as Promise<{ close: number }[]>,
          ]);
          const price = h.at(-1)?.close, prev = d.length > 1 ? d[d.length - 2].close : undefined;
          if (!stop) setRows((r) => ({ ...r, [i.key]: { price, chg: price && prev ? (price / prev - 1) * 100 : undefined, spark: h.map((x) => x.close) } }));
        } catch { /* ignore */ }
      }));
    };
    const live = onTicks((o) => setRows((r) => { const n = { ...r }; for (const [k, p] of Object.entries(o)) { const x = n[k]; if (x) n[k] = { ...x, price: p, chg: x.price && x.chg != null ? ((1 + x.chg / 100) * (p / x.price) - 1) * 100 : x.chg }; } return n; }));
    tick(); slow();
    const a = setInterval(tick, 5000), b = setInterval(slow, 60000);
    return () => { stop = true; live(); clearInterval(a); clearInterval(b); };
  }, []);

  return (
    <aside className="watch" aria-label="Figyelőlista">
      <div className="wh"><span>Figyelőlista</span><span>24ó</span></div>
      {CHART_INSTRUMENTS.map((i) => {
        const r = rows[i.key] ?? {}, up = (r.chg ?? 0) >= 0;
        return (
          <button key={i.key} className={`wr${i.key === active ? " on" : ""}`} onClick={() => onPick(i.key)}>
            <span className="wn"><b>{i.label}</b><small>{i.stock ? i.stock : i.binance.startsWith("OKX:") ? i.binance.slice(4).replace("-USDT-SWAP", "/USDT") : i.binance.replace("USDT", "/USDT")}</small></span>
            <Spark v={r.spark} up={up} />
            <span className="wp"><b>{r.price !== undefined ? r.price.toLocaleString("hu-HU", { minimumFractionDigits: i.digits, maximumFractionDigits: i.digits }) : "—"}</b>
              <small className={up ? "up" : "dn"}>{r.chg !== undefined ? `${up ? "+" : ""}${r.chg.toFixed(2)}%` : ""}</small></span>
          </button>
        );
      })}
      <p className="wf">Élő árak: Binance, OKX, részvény IEX · deviza óránként</p>
    </aside>
  );
}
