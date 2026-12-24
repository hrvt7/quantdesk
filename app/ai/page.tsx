import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "../elo/elo.css";
import type { Metadata, Viewport } from "next";
import { AI2K } from "@/lib/ai2k";
import Elo from "../elo/Elo";

export const metadata: Metadata = { title: "HRVT AI elemző", description: "The AI analyst's own virtual account.", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1, viewportFit: "cover" };
/** The same page as /elo, on the AI analyst's 2 000 € account; ?adas is the picture without controls, with the voice. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) { const q = await searchParams; return <Elo acc={AI2K} air={q.adas !== undefined} test={false} hang={q.hang !== undefined} />; }
