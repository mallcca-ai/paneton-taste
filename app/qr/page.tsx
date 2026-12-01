import type { Metadata } from "next";
import QrClient from "./QrClient";

export const metadata: Metadata = { title: "Panetón Taste · Código QR" };

export default function Page() {
  return <QrClient />;
}
