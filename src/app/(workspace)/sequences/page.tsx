import type { Metadata } from "next";
import { SequencesList } from "@/components/desk/sequences";

export const metadata: Metadata = { title: "Sequences" };

export default async function SequencesPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  return <SequencesList base="/sequences" query={await searchParams} />;
}
