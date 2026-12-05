"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { formString } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { enqueueLeadScore, processPendingJobs, runJob } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";
import { touch } from "../revalidate";

export async function runQueue() {
  const ctx = await requirePermission("jobs.manage");
  const results = await processPendingJobs();
  await writeAudit({ userId: ctx.user.id, action: "jobs.run", entity: "Job", meta: { count: results.length } });
  touch(["/admin/jobs", "/admin", "/leads", "/dashboard", "/notifications"]);
  redirect(`/admin/jobs?processed=${results.length}`);
}

export async function retryJob(formData: FormData) {
  const ctx = await requirePermission("jobs.manage");
  const id = formString(formData, "id");
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) redirect("/admin/jobs?error=missing");
  await prisma.job.update({ where: { id }, data: { status: "pending", lastError: "", runAt: new Date() } });
  const result = await runJob(id);
  await writeAudit({ userId: ctx.user.id, action: "jobs.retry", entity: "Job", entityId: id, meta: { status: result.status } });
  touch(["/admin/jobs", "/leads", "/dashboard", "/notifications"]);
  redirect(`/admin/jobs?retried=${result.status}`);
}

export async function queueRescore(formData: FormData) {
  const ctx = await requirePermission("jobs.manage");
  const leadId = formString(formData, "leadId");
  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead) redirect("/admin/jobs?error=missing");
  await enqueueLeadScore(leadId, ctx.user.id);
  await writeAudit({ userId: ctx.user.id, action: "jobs.enqueue", entity: "Job", entityId: leadId });
  touch(["/admin/jobs", `/leads/${leadId}`]);
  redirect("/admin/jobs?ok=queued");
}
