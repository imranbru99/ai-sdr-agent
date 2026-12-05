import type { Metadata } from "next";
import { CompanyEditor } from "@/components/desk/companies";

export const metadata: Metadata = { title: "New company" };

export default function AdminNewCompanyPage() {
  return <CompanyEditor returnTo="admin" />;
}
