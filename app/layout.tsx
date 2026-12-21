import "@fontsource-variable/outfit";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = { title: "HRVT Trading · vezérlőpult", description: "Élő grafikonok, tesztelt szabályok, AI elemző." };
export const viewport: Viewport = { themeColor: "#050a1c", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hu">
      <head>
      </head>
      <body>{children}</body>
    </html>
  );
}
