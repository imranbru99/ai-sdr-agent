import type { Metadata } from "next";
import { LeadWorkspace } from "@/components/desk/leads";

export const metadata: Metadata = { title: "Lead" };

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LeadWorkspace id={id} />;
}
