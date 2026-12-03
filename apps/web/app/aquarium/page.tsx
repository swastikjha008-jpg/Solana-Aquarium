import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/dashboard";

export const metadata: Metadata = {
  title: "Aquarium — Solana Aquarium",
  description: "A live visualization of sampled Solana mainnet activity as an aquatic ecosystem.",
};

export default function AquariumPage() {
  return <Dashboard />;
}
