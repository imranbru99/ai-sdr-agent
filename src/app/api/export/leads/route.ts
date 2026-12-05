import { NextResponse } from "next/server";
import { toCsv } from "@/lib/csv";
import { getAuthContext } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return new NextResponse("Sign in to export leads.", { status: 401 });
  if (!ctx.permissions.has("export.leads")) return new NextResponse("You cannot export leads.", { status: 403 });

  const leads = await prisma.lead.findMany({
    include: { company: true },
    orderBy: [{ score: "desc" }, { name: "asc" }],
  });
  const csv = toCsv([
    ["Name", "Title", "Email", "Phone", "Company", "Domain", "Industry", "Company size", "Country", "Status", "Score", "Source", "Pain point", "Created"],
    ...leads.map((lead) => [
      lead.name,
      lead.title,
      lead.email,
      lead.phone,
      lead.company.name,
      lead.company.domain,
      lead.company.industry,
      lead.company.size,
      lead.company.country,
      lead.status,
      String(lead.score),
      lead.source,
      lead.painPoint,
      lead.createdAt.toISOString(),
    ]),
  ]);

  return new NextResponse(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="leads.csv"',
      "Cache-Control": "no-store",
    },
  });
}
