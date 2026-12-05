"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { LEAD_STATUSES } from "@/lib/constants";
import { draftFirstTouch } from "@/lib/draft";
import { getFlags } from "@/lib/flags";
import { formString } from "@/lib/format";
import { requirePermission, requireUser } from "@/lib/guard";
import { enqueueLeadScore } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";
import { prismaMessage } from "@/lib/prisma-error";
import { computeLeadScore } from "@/lib/scoring";
import type { ActionState } from "@/lib/types";
import { emailSchema, issue, leadSchema, noteSchema } from "@/lib/validators";
import { touch } from "../revalidate";

async function ownerFor(formData: FormData, fallback: string, canAssign: boolean, existingOwner?: string | null) {
  if (!canAssign) return existingOwner ?? fallback;
  const requested = formString(formData, "ownerId");
  if (!requested) return existingOwner ?? fallback;
  const owner = await prisma.user.findUnique({ where: { id: requested } });
  if (!owner) return null;
  return owner.id;
}

export async function saveLead(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("leads.write");
  const id = formString(formData, "id");
  const parsed = leadSchema.safeParse({
    name: formString(formData, "name"),
    title: formString(formData, "title"),
    email: formString(formData, "email").toLowerCase(),
    phone: formString(formData, "phone"),
    companyId: formString(formData, "companyId"),
    status: formString(formData, "status") || "new",
    source: formString(formData, "source"),
    painPoint: formString(formData, "painPoint"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };

  const company = await prisma.company.findUnique({ where: { id: parsed.data.companyId } });
  if (!company) return { error: "Choose a company that exists on the desk." };

  const existing = id ? await prisma.lead.findUnique({ where: { id } }) : null;
  if (id && !existing) return { error: "That lead is no longer on the desk." };
  const ownerId = await ownerFor(formData, ctx.user.id, ctx.permissions.has("users.write"), existing?.ownerId);
  if (!ownerId) return { error: "Choose a teammate who still has an account." };

  const score = computeLeadScore({
    title: parsed.data.title,
    companySize: company.size,
    source: parsed.data.source,
  }).score;

  let leadId = id;
  try {
    if (existing) {
      await prisma.lead.update({ where: { id: existing.id }, data: { ...parsed.data, ownerId, score } });
    } else {
      const lead = await prisma.lead.create({ data: { ...parsed.data, ownerId, score } });
      leadId = lead.id;
    }
  } catch (error) {
    const message = prismaMessage(error, "A lead with that email already exists.");
    if (message) return { error: message };
    throw error;
  }

  await enqueueLeadScore(leadId, ctx.user.id);
  await writeAudit({
    userId: ctx.user.id,
    action: existing ? "lead.update" : "lead.create",
    entity: "Lead",
    entityId: leadId,
  });
  touch(["/leads", `/leads/${leadId}`, "/dashboard", "/admin", "/admin/leads"]);
  if (!existing) redirect(`/leads/${leadId}`);
  return { ok: "Lead saved. A scoring job is queued." };
}

export async function updateLeadStatus(formData: FormData) {
  const ctx = await requirePermission("leads.write");
  const id = formString(formData, "id");
  const status = formString(formData, "status");
  if (!LEAD_STATUSES.includes(status as (typeof LEAD_STATUSES)[number])) redirect(`/leads/${id}?error=missing`);
  await prisma.lead.update({ where: { id }, data: { status } });
  await writeAudit({ userId: ctx.user.id, action: "lead.status", entity: "Lead", entityId: id, meta: { status } });
  touch(["/leads", `/leads/${id}`, "/dashboard", "/admin"]);
  redirect(`/leads/${id}?ok=status`);
}

export async function deleteLead(formData: FormData) {
  const ctx = await requirePermission("leads.delete");
  const id = formString(formData, "id");
  await prisma.lead.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "lead.delete", entity: "Lead", entityId: id });
  touch(["/leads", "/dashboard", "/admin/leads", "/meetings"]);
  redirect("/leads?ok=deleted");
}

export async function addNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("notes.write");
  const parsed = noteSchema.safeParse({
    leadId: formString(formData, "leadId"),
    body: formString(formData, "body"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const lead = await prisma.lead.findUnique({ where: { id: parsed.data.leadId } });
  if (!lead) return { error: "That lead is no longer on the desk." };
  const note = await prisma.researchNote.create({
    data: { leadId: lead.id, authorId: ctx.user.id, body: parsed.data.body },
  });
  await writeAudit({ userId: ctx.user.id, action: "note.create", entity: "ResearchNote", entityId: note.id });
  touch([`/leads/${lead.id}`, "/admin/notes"]);
  return { ok: "Note added." };
}

export async function deleteNote(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx.permissions.has("notes.write") && !ctx.permissions.has("admin.access")) {
    redirect("/forbidden");
  }
  const id = formString(formData, "id");
  const note = await prisma.researchNote.findUnique({ where: { id } });
  if (!note) redirect("/leads?error=missing");
  if (note.authorId !== ctx.user.id && !ctx.permissions.has("admin.access")) redirect("/forbidden");
  await prisma.researchNote.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "note.delete", entity: "ResearchNote", entityId: id });
  touch([`/leads/${note.leadId}`, "/admin/notes"]);
  redirect(formString(formData, "returnTo") === "admin" ? "/admin/notes?ok=deleted" : `/leads/${note.leadId}?ok=deleted`);
}

export async function draftFirstEmail(formData: FormData) {
  const ctx = await requirePermission("emails.write");
  const flags = await getFlags();
  const leadId = formString(formData, "leadId");
  if (!flags.aiDraftsEnabled) redirect(`/leads/${leadId}?error=missing`);
  const lead = await prisma.lead.findUnique({ where: { id: leadId }, include: { company: true } });
  if (!lead) redirect("/leads?error=missing");
  const draft = draftFirstTouch({
    name: lead.name,
    title: lead.title,
    companyName: lead.company.name,
    industry: lead.company.industry,
    painPoint: lead.painPoint,
  });
  const email = await prisma.outreachEmail.create({
    data: {
      leadId: lead.id,
      subject: draft.subject,
      body: `${draft.body}${ctx.user.name}\n${ctx.user.title || "Sales development"}`,
      status: "draft",
    },
  });
  await writeAudit({ userId: ctx.user.id, action: "email.draft", entity: "OutreachEmail", entityId: email.id });
  touch([`/leads/${lead.id}`, "/admin/emails"]);
  redirect(`/leads/${lead.id}?ok=saved#outreach`);
}

export async function saveEmail(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("emails.write");
  const id = formString(formData, "id");
  const parsed = emailSchema.safeParse({
    leadId: formString(formData, "leadId"),
    subject: formString(formData, "subject"),
    body: formString(formData, "body"),
    status: formString(formData, "status") || "draft",
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const lead = await prisma.lead.findUnique({ where: { id: parsed.data.leadId } });
  if (!lead) return { error: "Choose a lead that still exists." };

  if (id) {
    await prisma.outreachEmail.update({
      where: { id },
      data: { subject: parsed.data.subject, body: parsed.data.body, status: parsed.data.status, leadId: parsed.data.leadId },
    });
    await writeAudit({ userId: ctx.user.id, action: "email.update", entity: "OutreachEmail", entityId: id });
    touch([`/leads/${parsed.data.leadId}`, "/admin/emails"]);
    return { ok: "Email saved." };
  }
  const email = await prisma.outreachEmail.create({ data: parsed.data });
  await writeAudit({ userId: ctx.user.id, action: "email.create", entity: "OutreachEmail", entityId: email.id });
  touch([`/leads/${parsed.data.leadId}`, "/admin/emails"]);
  redirect("/admin/emails?ok=saved");
}

export async function setEmailStatus(formData: FormData) {
  const ctx = await requirePermission("emails.write");
  const id = formString(formData, "id");
  const status = formString(formData, "status");
  if (!["draft", "sent", "replied"].includes(status)) redirect("/leads?error=missing");
  const email = await prisma.outreachEmail.findUnique({ where: { id }, include: { lead: true } });
  if (!email) redirect("/leads?error=missing");
  await prisma.outreachEmail.update({ where: { id }, data: { status } });
  if (status === "sent" && (email.lead.status === "new" || email.lead.status === "researching")) {
    await prisma.lead.update({ where: { id: email.leadId }, data: { status: "contacted" } });
  }
  if (status === "replied" && email.lead.status !== "qualified" && email.lead.status !== "disqualified") {
    await prisma.lead.update({ where: { id: email.leadId }, data: { status: "replied" } });
  }
  await writeAudit({ userId: ctx.user.id, action: "email.status", entity: "OutreachEmail", entityId: id, meta: { status } });
  touch([`/leads/${email.leadId}`, "/leads", "/admin/emails", "/dashboard"]);
  redirect(`/leads/${email.leadId}?ok=email#outreach`);
}

export async function deleteEmail(formData: FormData) {
  const ctx = await requirePermission("emails.write");
  const id = formString(formData, "id");
  const email = await prisma.outreachEmail.findUnique({ where: { id } });
  if (!email) redirect("/admin/emails?error=missing");
  await prisma.outreachEmail.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "email.delete", entity: "OutreachEmail", entityId: id });
  touch([`/leads/${email.leadId}`, "/admin/emails"]);
  const back = formString(formData, "returnTo");
  redirect(back === "admin" ? "/admin/emails?ok=deleted" : `/leads/${email.leadId}?ok=deleted`);
}
