import type { Metadata } from "next";
import { LeadsList } from "@/components/desk/leads";

export const metadata: Metadata = { title: "Leads" };

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; minScore?: string; page?: string; ok?: string; error?: string }>;
}) {
  const query = await searchParams;
  return <LeadsList base="/leads" query={query} />;
}
