import type { Metadata } from "next";
import ResultsClient from "./ResultsClient";

export const metadata: Metadata = {
  title: "Panetón Taste · Panel de resultados",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ResultsClient />;
}
