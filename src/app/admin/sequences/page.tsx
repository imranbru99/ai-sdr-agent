import type { Metadata } from "next";
import { SequencesList } from "@/components/desk/sequences";

export const metadata: Metadata = { title: "Admin sequences" };

export default async function AdminSequencesPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  return <SequencesList base="/admin/sequences" query={await searchParams} />;
}
