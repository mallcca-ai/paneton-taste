import type { Metadata } from "next";
import ConfigClient from "./ConfigClient";

export const metadata: Metadata = {
  title: "Panetón Taste · Configuración",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ConfigClient />;
}
