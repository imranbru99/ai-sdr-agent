import type { Metadata } from "next";
import { LeadCreate } from "@/components/desk/leads";

export const metadata: Metadata = { title: "New lead" };

export default function NewLeadPage() {
  return <LeadCreate />;
}
