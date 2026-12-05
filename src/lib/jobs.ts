import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { computeLeadScore } from "./scoring";

export async function recalculateLeadScore(leadId: string) {
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: { company: true },
  });
  if (!lead) throw new Error("Lead not found");
  const result = computeLeadScore({
    title: lead.title,
    companySize: lead.company.size,
    source: lead.source,
  });
  await prisma.lead.update({ where: { id: lead.id }, data: { score: result.score } });
  return { lead, ...result };
}

export async function scoreLeadAndNotify(leadId: string) {
  const result = await recalculateLeadScore(leadId);
  if (result.score < 80) return result;

  const where: Prisma.UserWhereInput = {
    notifyHighScore: true,
    OR: [{ role: { name: "ADMIN" } }, ...(result.lead.ownerId ? [{ id: result.lead.ownerId }] : [])],
  };
  const recipients = await prisma.user.findMany({ where });
  const title = `High-score lead: ${result.lead.name} at ${result.lead.company.name}`;
  const body = `${result.lead.name}, ${result.lead.title} at ${result.lead.company.name}, scored ${result.score} from ${result.lead.source}. Prioritize a first touch.`;

  for (const recipient of recipients) {
    const existing = await prisma.notification.findFirst({
      where: { userId: recipient.id, title, read: false },
    });
    if (existing) continue;
    await prisma.notification.create({
      data: { userId: recipient.id, title, body },
    });
  }
  return result;
}

export async function enqueueJob(type: string, payload: Record<string, unknown>, userId?: string | null) {
  return prisma.job.create({
    data: {
      type,
      payload: JSON.stringify(payload),
      createdById: userId || null,
      status: "pending",
    },
  });
}

export async function enqueueLeadScore(leadId: string, userId?: string | null) {
  const pending = await prisma.job.findFirst({
    where: { type: "LEAD_SCORE", status: "pending", payload: { contains: `"${leadId}"` } },
  });
  if (pending) return pending;
  return enqueueJob("LEAD_SCORE", { leadId }, userId);
}

export async function runJob(id: string) {
  const claimed = await prisma.job.updateMany({
    where: { id, status: { in: ["pending", "failed"] } },
    data: { status: "running", attempts: { increment: 1 }, startedAt: new Date(), lastError: "" },
  });
  if (claimed.count === 0) {
    const existing = await prisma.job.findUnique({ where: { id } });
    return { id, status: existing?.status ?? "missing", error: "Job was not waiting to run." };
  }

  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) return { id, status: "missing", error: "Job not found" };

  try {
    let payload: { leadId?: string } = {};
    try {
      payload = JSON.parse(job.payload) as { leadId?: string };
    } catch {
      throw new Error("Job payload is not valid JSON");
    }
    if (job.type === "LEAD_SCORE") {
      if (!payload.leadId) throw new Error("LEAD_SCORE payload is missing leadId");
      await scoreLeadAndNotify(payload.leadId);
    } else {
      throw new Error(`Unknown job type ${job.type}`);
    }
    await prisma.job.update({
      where: { id },
      data: { status: "completed", finishedAt: new Date(), lastError: "" },
    });
    return { id, status: "completed" as const };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Job failed";
    await prisma.job.update({
      where: { id },
      data: { status: "failed", lastError: message, finishedAt: new Date() },
    });
    return { id, status: "failed" as const, error: message };
  }
}

export async function processPendingJobs(limit = 50) {
  const jobs = await prisma.job.findMany({
    where: { status: "pending", runAt: { lte: new Date() } },
    orderBy: { createdAt: "asc" },
    take: limit,
  });
  const results = [];
  for (const job of jobs) {
    results.push(await runJob(job.id));
  }
  return results;
}
