import type { Metadata } from "next";
import LandingClient from "./LandingClient";

export const metadata: Metadata = { title: "Panetón Taste · Regístrate" };

export default function Page() {
  return <LandingClient />;
}
