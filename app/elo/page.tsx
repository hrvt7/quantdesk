import "@fontsource-variable/geologica";
import "./elo.css";
import type { Metadata, Viewport } from "next";
import Elo from "./Elo";

export const metadata: Metadata = { title: "HRVT Élő", description: "Élő 3D grafikon: a rendszer rajzol, jelez és megindokol.", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#0c0f12", width: "device-width", initialScale: 1, viewportFit: "cover" };
export default function Page() { return <Elo />; }
