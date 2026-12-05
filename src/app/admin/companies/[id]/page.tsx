import type { Metadata } from "next";
import { CompanyEditor } from "@/components/desk/companies";

export const metadata: Metadata = { title: "Edit company" };

export default async function AdminCompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CompanyEditor id={id} returnTo="admin" />;
}
