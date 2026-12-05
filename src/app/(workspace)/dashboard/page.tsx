import type { Metadata } from "next";
import { HorizontalBars } from "@/components/charts";
import { PageHeader, ScoreBadge } from "@/components/ui";
import { labelOf } from "@/lib/constants";
import { getFlags } from "@/lib/flags";
import { formatWhen } from "@/lib/format";
import { averageScore, meetingWeeks, meetingsThisWeek, pipelineCounts } from "@/lib/metrics";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const flags = await getFlags();
  const [pipeline, weeks, weekCount, average, leads, meetings] = await Promise.all([
    pipelineCounts(),
    meetingWeeks(),
    meetingsThisWeek(),
    averageScore(),
    prisma.lead.findMany({ include: { company: true }, orderBy: { updatedAt: "desc" }, take: 6 }),
    prisma.meeting.findMany({
      where: { start: { gte: new Date() }, status: { not: "cancelled" } },
      include: { lead: true },
      orderBy: { start: "asc" },
      take: 5,
    }),
  ]);
  const total = pipeline.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Today" title="Dashboard" description="Pipeline, this week’s meetings, and the average score across the book." />
      <section className="grid gap-4 md:grid-cols-3">
        <article className="card p-5">
          <p className="text-sm text-muted">Leads</p>
          <p className="font-serif text-4xl">{total}</p>
        </article>
        <article className="card p-5">
          <p className="text-sm text-muted">Meetings this week</p>
          <p className="font-serif text-4xl">{weekCount}</p>
          <p className="text-xs text-muted">Cancelled meetings are excluded.</p>
        </article>
        <article className="card p-5">
          <p className="text-sm text-muted">Average lead score</p>
          {flags.aiScoringEnabled ? (
            <p className="font-serif text-4xl">{average ?? "—"}</p>
          ) : (
            <p className="mt-2 text-sm text-muted">Scoring is off. An admin can turn the badge back on in settings.</p>
          )}
        </article>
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
      <section className="grid gap-4 lg:grid-cols-2">
        <article className="card p-5">
          <h2 className="font-serif text-2xl">Recent leads</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {leads.map((lead) => (
              <li key={lead.id} className="flex items-center justify-between gap-3">
                <a className="font-semibold underline-offset-2 hover:underline" href={`/leads/${lead.id}`}>
                  {lead.name}
                </a>
                <span className="flex items-center gap-2 text-muted">
                  {labelOf(lead.status)}
                  {flags.aiScoringEnabled ? <ScoreBadge score={lead.score} /> : null}
                </span>
              </li>
            ))}
          </ul>
        </article>
        <article className="card p-5">
          <h2 className="font-serif text-2xl">Upcoming meetings</h2>
          {meetings.length === 0 ? <p className="mt-3 text-sm text-muted">Nothing upcoming.</p> : null}
          <ul className="mt-3 grid gap-2 text-sm">
            {meetings.map((meeting) => (
              <li key={meeting.id}>
                <a className="font-semibold underline-offset-2 hover:underline" href={`/leads/${meeting.leadId}`}>
                  {meeting.lead.name}
                </a>{" "}
                · {formatWhen(meeting.start)}
              </li>
            ))}
          </ul>
          <a className="btn btn-secondary mt-4" href="/meetings">
            Meeting desk
          </a>
        </article>
      </section>
    </div>
  );
}
