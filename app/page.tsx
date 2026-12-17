import type { Metadata } from "next";
import VotingClient from "./VotingClient";

const TITULO = "Panetón Taste · Fluor";
const DESCRIPCION = "Cata a ciegas de panetones: califica cada uno del 1 al 10.";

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
  return <VotingClient />;
}
