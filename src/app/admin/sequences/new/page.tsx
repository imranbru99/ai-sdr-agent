import type { Metadata } from "next";
import { SequenceEditor } from "@/components/desk/sequences";

export const metadata: Metadata = { title: "New sequence" };

export default function AdminNewSequencePage() {
  return <SequenceEditor returnTo="admin" />;
}
