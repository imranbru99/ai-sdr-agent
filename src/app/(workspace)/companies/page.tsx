import type { Metadata } from "next";
import { CompaniesList } from "@/components/desk/companies";

export const metadata: Metadata = { title: "Companies" };

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<{ q?: string; ok?: string; error?: string }> }) {
  return <CompaniesList base="/companies" query={await searchParams} />;
}
