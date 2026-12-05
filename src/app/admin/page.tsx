import type { Metadata } from "next";
import { HorizontalBars } from "@/components/charts";
import { PageHeader } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { meetingWeeks, meetingsThisWeek, pipelineCounts } from "@/lib/metrics";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminHomePage() {
  const [pipeline, weeks, weekCount, users, companies, failedJobs, messages, audits] = await Promise.all([
    pipelineCounts(),
    meetingWeeks(),
    meetingsThisWeek(),
    prisma.user.count(),
    prisma.company.count(),
    prisma.job.count({ where: { status: "failed" } }),
    prisma.contactMessage.count(),
    prisma.auditLog.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 6 }),
  ]);
  const leads = pipeline.reduce((sum, item) => sum + item.value, 0);
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Admin" title="Workspace health" description="Pipeline shape, meeting volume, and the latest audit entries." />
      <section className="grid gap-4 md:grid-cols-4">
        {[
          ["Leads", leads],
          ["Meetings this week", weekCount],
          ["Users", users],
          ["Companies", companies],
        ].map(([label, value]) => (
          <article key={String(label)} className="card p-4">
            <p className="text-sm text-muted">{label}</p>
            <p className="font-serif text-3xl">{value}</p>
          </article>
        ))}
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <article className="card p-5">
          <h2 className="font-serif text-2xl">Leads by status</h2>
          <HorizontalBars label="Leads by status" items={pipeline} />
        </article>
        <article className="card p-5">
          <h2 className="font-serif text-2xl">Meetings by week</h2>
          <HorizontalBars label="Meetings by week" items={weeks} />
        </article>
      </section>
      <section className="grid gap-4 md:grid-cols-2">
        <article className="card p-5">
          <h2 className="font-serif text-2xl">Attention</h2>
          <p className="mt-2 text-sm">{failedJobs} failed job{failedJobs === 1 ? "" : "s"}.</p>
          <p className="text-sm">{messages} contact message{messages === 1 ? "" : "s"}.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a className="btn btn-secondary" href="/admin/jobs">Job monitor</a>
            <a className="btn btn-secondary" href="/admin/messages">Inbox</a>
          </div>
        </article>
        <article className="card p-5">
          <h2 className="font-serif text-2xl">Recent audit</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {audits.map((entry) => (
              <li key={entry.id}>
                {entry.action} · {entry.entity} · {entry.user?.name ?? "System"} · {formatWhen(entry.createdAt)}
              </li>
            ))}
          </ul>
        </article>
      </section>
    </div>
  );
}
