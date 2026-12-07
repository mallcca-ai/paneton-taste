import type { Metadata } from "next";
import HomeClient from "./HomeClient";

const TITULO = "Panetón Taste · Fluor";
const DESCRIPCION = "Anota el panetón que traerás y mira los que ya están, para no repetir.";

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
  return <HomeClient />;
}
