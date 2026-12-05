import type { Metadata } from "next";
import { LeadsList } from "@/components/desk/leads";

export const metadata: Metadata = { title: "Admin leads" };

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; minScore?: string; page?: string; ok?: string; error?: string }>;
}) {
  return <LeadsList base="/admin/leads" query={await searchParams} />;
}
