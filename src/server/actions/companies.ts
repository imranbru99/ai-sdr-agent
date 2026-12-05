"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { formString } from "@/lib/format";
import { enqueueLeadScore } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";
import { prismaMessage } from "@/lib/prisma-error";
import { requirePermission } from "@/lib/guard";
import { computeLeadScore } from "@/lib/scoring";
import type { ActionState } from "@/lib/types";
import { companySchema, issue } from "@/lib/validators";
import { touch } from "../revalidate";

export async function saveCompany(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("companies.write");
  const id = formString(formData, "id");
  const parsed = companySchema.safeParse({
    name: formString(formData, "name"),
    domain: formString(formData, "domain").toLowerCase(),
    industry: formString(formData, "industry"),
    size: formString(formData, "size"),
    country: formString(formData, "country"),
    notes: formString(formData, "notes"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };

  const admin = formString(formData, "returnTo") === "admin";
  try {
    if (id) {
      const existing = await prisma.company.findUnique({ where: { id } });
      if (!existing) return { error: "That company is no longer on the desk." };
      await prisma.company.update({ where: { id }, data: parsed.data });
      if (existing.size !== parsed.data.size) {
        const leads = await prisma.lead.findMany({ where: { companyId: id } });
        for (const lead of leads) {
          const score = computeLeadScore({ title: lead.title, companySize: parsed.data.size, source: lead.source }).score;
          await prisma.lead.update({ where: { id: lead.id }, data: { score } });
          await enqueueLeadScore(lead.id, ctx.user.id);
        }
      }
      await writeAudit({ userId: ctx.user.id, action: "company.update", entity: "Company", entityId: id });
      touch(["/companies", `/companies/${id}`, "/admin/companies", "/leads", "/dashboard"]);
      return { ok: existing.size !== parsed.data.size ? "Company saved. Lead scores were refreshed and queued." : "Company saved." };
    }
    const company = await prisma.company.create({ data: parsed.data });
    await writeAudit({ userId: ctx.user.id, action: "company.create", entity: "Company", entityId: company.id });
    touch(["/companies", "/admin/companies"]);
    redirect(admin ? `/admin/companies/${company.id}` : `/companies/${company.id}`);
  } catch (error) {
    const message = prismaMessage(error, "A company with that name could not be saved.");
    if (message) return { error: message };
    throw error;
  }
}

export async function deleteCompany(formData: FormData) {
  const ctx = await requirePermission("companies.delete");
  const id = formString(formData, "id");
  const admin = formString(formData, "returnTo") === "admin";
  const leads = await prisma.lead.count({ where: { companyId: id } });
  if (leads > 0) redirect(admin ? "/admin/companies?error=in-use" : "/companies?error=in-use");
  try {
    await prisma.company.delete({ where: { id } });
  } catch (error) {
    const message = prismaMessage(error, "That company could not be deleted.");
    if (message) redirect(admin ? "/admin/companies?error=in-use" : "/companies?error=in-use");
    throw error;
  }
  await writeAudit({ userId: ctx.user.id, action: "company.delete", entity: "Company", entityId: id });
  touch(["/companies", "/admin/companies"]);
  redirect(admin ? "/admin/companies?ok=deleted" : "/companies?ok=deleted");
}
