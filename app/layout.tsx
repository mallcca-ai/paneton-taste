import type { Metadata, Viewport } from "next";
import Header from "@/components/Header";
import Snow from "@/components/Snow";
import { EVENTO } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  title: `${EVENTO.titulo} · Votación`,
  description: "Vota por tu panetón favorito en el Panetón Taste.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFFFFF",
};

// Satoshi (Fontshare) para todo; IBM Plex Mono solo para las etiquetas.
const FUENTES = [
  "https://api.fontshare.com/v2/css?f[]=satoshi@400,401,500,700,900,901&display=swap",
  "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&display=swap",
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        {FUENTES.map((href) => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
      </head>
      <body>
        <Snow />
        <Header />
        <main className="container">{children}</main>
        <footer className="site-footer">
          <span>{EVENTO.empresa.toUpperCase()}</span>
          <span aria-hidden="true">·</span>
          <span>{EVENTO.titulo.toUpperCase()} {EVENTO.edicion.split(" ")[0]}</span>
        </footer>
      </body>
    </html>
  );
}
