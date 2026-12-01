import type { Metadata } from "next";
import ResultsClient from "./ResultsClient";

export const metadata: Metadata = { title: "Panetón Taste · Resultados" };

export default function Page() {
  return <ResultsClient />;
}
