import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Audit log" };

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ entity?: string; q?: string }> }) {
  await requirePermission("audit.read");
  const query = await searchParams;
  const entity = query.entity?.trim() ?? "";
  const q = query.q?.trim() ?? "";
  const rows = await prisma.auditLog.findMany({
    where: {
      ...(entity ? { entity: { contains: entity } } : {}),
      ...(q ? { OR: [{ action: { contains: q } }, { entityId: { contains: q } }, { meta: { contains: q } }] } : {}),
    },
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="History" title="Audit log" description="Entries are append-only. They record who changed a record, not a full undo." />
      <form className="flex flex-wrap gap-3" method="get">
        <label className="grid gap-1 text-sm font-semibold">
          Entity
          <input className="field" name="entity" defaultValue={entity} placeholder="Lead" />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Search
          <input className="field" name="q" defaultValue={q} placeholder="Action or id" />
        </label>
        <button className="btn btn-secondary self-end" type="submit">Filter</button>
      </form>
      <div className="card overflow-x-auto" tabIndex={0}>
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr>
              {["When", "Who", "Action", "Entity", "Meta"].map((column) => (
                <th key={column} className="th">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="td">{formatWhen(row.createdAt)}</td>
                <td className="td">{row.user?.name ?? "System"}</td>
                <td className="td">{row.action}</td>
                <td className="td">{row.entity} {row.entityId}</td>
                <td className="td">{row.meta || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
