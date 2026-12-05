import type { Metadata } from "next";
import { SequenceEditor } from "@/components/desk/sequences";

export const metadata: Metadata = { title: "Edit sequence" };

export default async function AdminSequencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SequenceEditor id={id} returnTo="admin" />;
}
