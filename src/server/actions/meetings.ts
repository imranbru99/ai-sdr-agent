"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { formString } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import type { ActionState } from "@/lib/types";
import { issue, meetingSchema } from "@/lib/validators";
import { touch } from "../revalidate";

function readWindow(formData: FormData) {
  const start = new Date(formString(formData, "start"));
  const end = new Date(formString(formData, "end"));
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return { error: "Enter a start and end." };
  if (end <= start) return { error: "The meeting must end after it starts." };
  if (end.getTime() - start.getTime() > 8 * 60 * 60 * 1000) return { error: "Keep the meeting to 8 hours or less." };
  return { start, end };
}

export async function bookMeeting(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("meetings.write");
  const parsed = meetingSchema.safeParse({
    leadId: formString(formData, "leadId"),
    channel: formString(formData, "channel"),
    status: formString(formData, "status") || "booked",
    notes: formString(formData, "notes"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const window = readWindow(formData);
  if ("error" in window) return window;
  const lead = await prisma.lead.findUnique({ where: { id: parsed.data.leadId } });
  if (!lead) return { error: "Choose a lead that still exists." };

  const meeting = await prisma.meeting.create({
    data: {
      leadId: lead.id,
      bookedById: ctx.user.id,
      start: window.start,
      end: window.end,
      channel: parsed.data.channel,
      status: parsed.data.status,
      notes: parsed.data.notes,
    },
  });
  if (formString(formData, "qualify") === "on" && lead.status !== "disqualified") {
    await prisma.lead.update({ where: { id: lead.id }, data: { status: "qualified" } });
  }
  await writeAudit({ userId: ctx.user.id, action: "meeting.create", entity: "Meeting", entityId: meeting.id });
  touch(["/meetings", `/leads/${lead.id}`, "/dashboard", "/admin/meetings"]);
  const back = formString(formData, "returnTo");
  if (back === "lead") redirect(`/leads/${lead.id}?ok=meeting#meetings`);
  if (back === "admin") redirect("/admin/meetings?ok=meeting");
  redirect("/meetings?ok=meeting");
}

export async function updateMeeting(formData: FormData) {
  const ctx = await requirePermission("meetings.write");
  const id = formString(formData, "id");
  const parsed = meetingSchema.safeParse({
    leadId: formString(formData, "leadId"),
    channel: formString(formData, "channel"),
    status: formString(formData, "status"),
    notes: formString(formData, "notes"),
  });
  if (!parsed.success) redirect("/meetings?error=missing");
  const window = readWindow(formData);
  if ("error" in window) redirect("/meetings?error=missing");
  await prisma.meeting.update({
    where: { id },
    data: {
      leadId: parsed.data.leadId,
      channel: parsed.data.channel,
      status: parsed.data.status,
      notes: parsed.data.notes,
      start: window.start,
      end: window.end,
    },
  });
  await writeAudit({ userId: ctx.user.id, action: "meeting.update", entity: "Meeting", entityId: id });
  touch(["/meetings", `/leads/${parsed.data.leadId}`, "/dashboard", "/admin/meetings"]);
  redirect(formString(formData, "returnTo") === "admin" ? "/admin/meetings?ok=saved" : "/meetings?ok=saved");
}

export async function deleteMeeting(formData: FormData) {
  const ctx = await requirePermission("meetings.delete");
  const id = formString(formData, "id");
  const meeting = await prisma.meeting.findUnique({ where: { id } });
  if (!meeting) redirect("/meetings?error=missing");
  await prisma.meeting.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "meeting.delete", entity: "Meeting", entityId: id });
  touch(["/meetings", `/leads/${meeting.leadId}`, "/dashboard", "/admin/meetings"]);
  redirect(formString(formData, "returnTo") === "admin" ? "/admin/meetings?ok=deleted" : "/meetings?ok=deleted");
}
