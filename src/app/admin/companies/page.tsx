import type { Metadata } from "next";
import { CompaniesList } from "@/components/desk/companies";

export const metadata: Metadata = { title: "Admin companies" };

export default async function AdminCompaniesPage({ searchParams }: { searchParams: Promise<{ q?: string; ok?: string; error?: string }> }) {
  return <CompaniesList base="/admin/companies" query={await searchParams} />;
}
