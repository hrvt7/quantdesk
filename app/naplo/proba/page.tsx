import "@fontsource-variable/raleway";
import "../naplo.css";
import type { Metadata, Viewport } from "next";
import { Proba } from "../Naplo";

export const metadata: Metadata = { title: "HRVT, próba a saját kötéseiddel", description: "Kereskedési napló a saját kötéseidből.", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#060b0a", width: "device-width", initialScale: 1, viewportFit: "cover" };
export default function Page() { return <Proba />; }
