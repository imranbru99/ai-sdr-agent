import { LEAD_STATUSES, labelOf } from "./constants";
import { addDays, startOfWeek, weekSeries } from "./format";
import { prisma } from "./prisma";

export async function pipelineCounts() {
  const grouped = await prisma.lead.groupBy({ by: ["status"], _count: { _all: true } });
  const map = new Map(grouped.map((row) => [row.status, row._count._all]));
  return LEAD_STATUSES.map((status) => ({
    status,
    label: labelOf(status),
    value: map.get(status) ?? 0,
  }));
}

export async function meetingWeeks() {
  const start = addDays(startOfWeek(), -49);
  const meetings = await prisma.meeting.findMany({
    where: { start: { gte: start } },
    select: { start: true },
  });
  return weekSeries(meetings.map((meeting) => meeting.start));
}

export async function meetingsThisWeek() {
  const start = startOfWeek();
  const end = addDays(start, 7);
  return prisma.meeting.count({
    where: { start: { gte: start, lt: end }, status: { not: "cancelled" } },
  });
}

export async function averageScore() {
  const aggregate = await prisma.lead.aggregate({ _avg: { score: true }, _count: true });
  if (!aggregate._count || aggregate._avg.score == null) return null;
  return Math.round(aggregate._avg.score);
}
