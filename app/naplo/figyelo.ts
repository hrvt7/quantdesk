"use client";
import { useEffect, useState } from "react";
import type { Note } from "@/lib/figyelo-piac";

/** The market watch's notes (/api/figyelo), asked once a minute however many parts of the page read them. */
let cache: Note[] | null = null, bad = false, timer: ReturnType<typeof setInterval> | null = null; const subs = new Set<() => void>();
async function load() { if (typeof document !== "undefined" && document.visibilityState === "hidden") return; try { const r = await fetch("/api/figyelo"), d = await r.json(); if (r.ok && Array.isArray(d)) { cache = d; bad = false; } else bad = true; } catch { bad = true; } subs.forEach((f) => f()); }
export function useNotes(): { notes: Note[] | null; bad: boolean } {
  const [, set] = useState(0);
  useEffect(() => { const f = () => set((x) => x + 1); subs.add(f); if (subs.size === 1) { load(); timer = setInterval(load, 60000); } return () => { subs.delete(f); if (!subs.size && timer) { clearInterval(timer); timer = null; } }; }, []);
  return { notes: cache, bad };
}
