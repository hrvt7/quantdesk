import "@fontsource-variable/raleway";
import "./naplo.css";
import type { Metadata, Viewport } from "next";
import Naplo from "./Naplo";

export const metadata: Metadata = { title: "HRVT Napló", description: "Saját kereskedési napló.", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#0a0907", width: "device-width", initialScale: 1, viewportFit: "cover" };
export default function Page() { return <Naplo />; }
