import type { Metadata } from "next";
import VotingClient from "./VotingClient";

export const metadata: Metadata = { title: "Panetón Taste · Votar" };

export default function Page() {
  return <VotingClient />;
}
