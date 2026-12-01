import type { Metadata } from "next";
import LandingClient from "./LandingClient";

const TITULO = "Panetón Taste · Cuenta regresiva";
const DESCRIPCION = "Cata a ciegas navideña de panetones. Muy pronto abre la votación.";

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRIPCION,
  openGraph: {
    title: TITULO,
    description: DESCRIPCION,
    type: "website",
    locale: "es_PE",
    siteName: "Panetón Taste",
  },
};

export default function Page() {
  return <LandingClient />;
}
