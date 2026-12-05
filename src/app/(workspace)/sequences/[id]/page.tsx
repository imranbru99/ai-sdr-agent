import type { Metadata } from "next";
import { SequenceEditor } from "@/components/desk/sequences";

export const metadata: Metadata = { title: "Sequence" };

export default async function SequencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SequenceEditor id={id} />;
}
