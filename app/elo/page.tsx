import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./elo.css";
import type { Metadata, Viewport } from "next";
import Elo from "./Elo";

export const metadata: Metadata = { title: "HRVT Live", description: "An AI trader running a virtual account on live prices: what it sees, what it trades, and why.", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#070a12", width: "device-width", initialScale: 1, viewportFit: "cover" };
/** /elo is the page to use; /elo?adas is the picture for the live stream (1280 x 720, no controls); /elo?adas&teszt turns fast and shows example alerts, to see how it works; &hang starts the voice without a click where the browser allows it (OBS). */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) { const q = await searchParams; return <Elo air={q.adas !== undefined} test={q.teszt !== undefined} hang={q.hang !== undefined} />; }
