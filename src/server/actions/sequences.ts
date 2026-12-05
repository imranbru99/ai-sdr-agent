"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { ENROLLMENT_STATUSES } from "@/lib/constants";
import { formString } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { prismaMessage } from "@/lib/prisma-error";
import type { ActionState } from "@/lib/types";
import { issue, sequenceSchema, stepsSchema } from "@/lib/validators";
import { touch } from "../revalidate";

function destination(id: string, returnTo: string) {
  return returnTo === "admin" ? `/admin/sequences/${id}` : `/sequences/${id}`;
}

export async function saveSequence(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("sequences.write");
  const id = formString(formData, "id");
  const parsed = sequenceSchema.safeParse({
    name: formString(formData, "name"),
    description: formString(formData, "description"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };

  let stepsRaw: unknown;
  try {
    stepsRaw = JSON.parse(formString(formData, "stepsJson") || "[]");
  } catch {
    return { error: "The steps could not be read. Add them again." };
  }
  const steps = stepsSchema.safeParse(stepsRaw);
  if (!steps.success) return { error: issue(steps.error) };
  for (const [index, step] of steps.data.entries()) {
    if (step.channel === "email" && step.subject.trim().length < 2) {
      return { error: `Step ${index + 1} needs an email subject.` };
    }
  }

  const active = formString(formData, "active") === "true";
  const returnTo = formString(formData, "returnTo");
  const stepRows = steps.data.map((step, index) => ({
    order: index + 1,
    channel: step.channel,
    delayDays: step.delayDays,
    subject: step.subject.trim(),
    body: step.body.trim(),
  }));

  let sequenceId = id;
  try {
    if (id) {
      await prisma.sequence.update({
        where: { id },
        data: {
          name: parsed.data.name,
          description: parsed.data.description,
          active,
          steps: { deleteMany: {}, create: stepRows },
        },
      });
    } else {
      const sequence = await prisma.sequence.create({
        data: {
          name: parsed.data.name,
          description: parsed.data.description,
          active,
          ownerId: ctx.user.id,
          steps: { create: stepRows },
        },
      });
      sequenceId = sequence.id;
    }
  } catch (error) {
    const message = prismaMessage(error, "That sequence could not be saved.");
    if (message) return { error: message };
    throw error;
  }

  await writeAudit({
    userId: ctx.user.id,
    action: id ? "sequence.update" : "sequence.create",
    entity: "Sequence",
    entityId: sequenceId,
  });
  touch(["/sequences", `/sequences/${sequenceId}`, "/admin/sequences"]);
  if (!id) redirect(destination(sequenceId, returnTo));
  return { ok: "Sequence saved." };
}

export async function deleteSequence(formData: FormData) {
  const ctx = await requirePermission("sequences.delete");
  const id = formString(formData, "id");
  await prisma.sequence.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "sequence.delete", entity: "Sequence", entityId: id });
  touch(["/sequences", "/admin/sequences", "/leads"]);
  redirect(formString(formData, "returnTo") === "admin" ? "/admin/sequences?ok=deleted" : "/sequences?ok=deleted");
}

export async function enrollLead(formData: FormData) {
  const ctx = await requirePermission("sequences.write");
  const sequenceId = formString(formData, "sequenceId");
  const leadId = formString(formData, "leadId");
  const sequence = await prisma.sequence.findUnique({ where: { id: sequenceId } });
  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  const back = destination(sequenceId, formString(formData, "returnTo"));
  if (!sequence || !lead) redirect(`${back}?error=missing`);
  try {
    await prisma.sequenceEnrollment.create({
      data: { sequenceId, leadId, status: "active", currentStep: 0 },
    });
  } catch (error) {
    if (prismaMessage(error, "duplicate")) redirect(`${back}?error=already-enrolled`);
    throw error;
  }
  await writeAudit({ userId: ctx.user.id, action: "enrollment.create", entity: "SequenceEnrollment", entityId: `${sequenceId}:${leadId}` });
  touch(["/sequences", `/sequences/${sequenceId}`, `/leads/${leadId}`, "/admin/sequences"]);
  redirect(`${back}?ok=enrolled`);
}

export async function updateEnrollment(formData: FormData) {
  const ctx = await requirePermission("sequences.write");
  const id = formString(formData, "id");
  const status = formString(formData, "status");
  const currentStep = Number.parseInt(formString(formData, "currentStep") || "0", 10);
  if (!ENROLLMENT_STATUSES.includes(status as (typeof ENROLLMENT_STATUSES)[number])) redirect("/sequences?error=missing");
  const enrollment = await prisma.sequenceEnrollment.findUnique({
    where: { id },
    include: { sequence: { include: { steps: true } } },
  });
  if (!enrollment) redirect("/sequences?error=missing");
  if (!Number.isInteger(currentStep) || currentStep < 0 || currentStep > enrollment.sequence.steps.length) {
    redirect(`/sequences/${enrollment.sequenceId}?error=missing`);
  }
  await prisma.sequenceEnrollment.update({ where: { id }, data: { status, currentStep } });
  await writeAudit({ userId: ctx.user.id, action: "enrollment.update", entity: "SequenceEnrollment", entityId: id });
  touch([`/sequences/${enrollment.sequenceId}`, `/leads/${enrollment.leadId}`]);
  redirect(`/sequences/${enrollment.sequenceId}?ok=saved`);
}

export async function unenrollLead(formData: FormData) {
  const ctx = await requirePermission("sequences.write");
  const id = formString(formData, "id");
  const enrollment = await prisma.sequenceEnrollment.findUnique({ where: { id } });
  if (!enrollment) redirect("/sequences?error=missing");
  await prisma.sequenceEnrollment.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "enrollment.delete", entity: "SequenceEnrollment", entityId: id });
  touch([`/sequences/${enrollment.sequenceId}`, `/leads/${enrollment.leadId}`]);
  redirect(`/sequences/${enrollment.sequenceId}?ok=deleted`);
}
