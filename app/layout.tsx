import type { Metadata, Viewport } from "next";
import Header from "@/components/Header";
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
  themeColor: "#F4EEE2",
};

// Aplica el tema guardado antes del primer pintado (tema claro por defecto).
const scriptTema = `(function(){try{var t=localStorage.getItem('paneton-taste:tema');document.documentElement.dataset.theme=t==='dark'?'dark':'light';var m=document.querySelector('meta[name="theme-color"]');if(m&&t==='dark')m.setAttribute('content','#101612');}catch(e){document.documentElement.dataset.theme='light';}})();`;

const FUENTES =
  "https://fonts.googleapis.com/css2?family=Libre+Caslon+Text:ital,wght@0,400;0,700;1,400&family=Hanken+Grotesk:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-theme="light" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href={FUENTES} />
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body>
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
