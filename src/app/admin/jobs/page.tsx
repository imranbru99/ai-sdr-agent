import type { Metadata } from "next";
import { queueRescore, retryJob, runQueue } from "@/server/actions/jobs";
import { ConfirmForm } from "@/components/confirm-form";
import { Flash, PageHeader, SelectField } from "@/components/ui";
import { labelOf } from "@/lib/constants";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Jobs" };

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string; processed?: string; retried?: string }>;
}) {
  await requirePermission("jobs.manage");
  const query = await searchParams;
  const [jobs, leads] = await Promise.all([
    prisma.job.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { createdBy: true } }),
    prisma.lead.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, company: { select: { name: true } } } }),
  ]);
  const processed = Number.parseInt(query.processed || "", 10);
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Queue"
        title="Job monitor"
        description="LEAD_SCORE jobs recalculate the stored score and notify people when it reaches 80."
        action={
          <form action={runQueue}>
            <button className="btn btn-primary" type="submit">Run pending jobs</button>
          </form>
        }
      />
      <Flash ok={query.ok} error={query.error} />
      {Number.isInteger(processed) ? <p role="status" className="banner-ok">Processed {processed} pending job{processed === 1 ? "" : "s"}.</p> : null}
      {query.retried ? <p role="status" className="banner-ok">Retry finished with status {query.retried}.</p> : null}
      <form action={queueRescore} className="card flex flex-wrap items-end gap-3 p-4">
        <SelectField label="Queue a rescore" name="leadId" required>
          {leads.map((lead) => (
            <option key={lead.id} value={lead.id}>{lead.name} · {lead.company.name}</option>
          ))}
        </SelectField>
        <button className="btn btn-secondary" type="submit">Queue rescore</button>
      </form>
      <div className="card overflow-x-auto" tabIndex={0}>
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead>
            <tr>
              {["Type", "Status", "Attempts", "Error", "Created", ""].map((column) => (
                <th key={column || "retry"} className="th">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id}>
                <td className="td">{job.type}</td>
                <td className="td">{labelOf(job.status)}</td>
                <td className="td">{job.attempts}</td>
                <td className="td">{job.lastError || "—"}</td>
                <td className="td">{formatWhen(job.createdAt)}{job.createdBy ? ` · ${job.createdBy.name}` : ""}</td>
                <td className="td">
                  {job.status === "failed" || job.status === "completed" ? (
                    <ConfirmForm action={retryJob} danger={false} message="Run this job again?" label="Retry" hidden={{ id: job.id }} />
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
