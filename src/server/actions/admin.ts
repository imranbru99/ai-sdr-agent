"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { getFlags, upsertSetting } from "@/lib/flags";
import { formString } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { prismaMessage } from "@/lib/prisma-error";
import { setSession } from "@/lib/session";
import type { ActionState } from "@/lib/types";
import {
  blogSchema,
  issue,
  mediaSchema,
  notificationSchema,
  passwordSchema,
  pricingSchema,
  roleSchema,
  testimonialSchema,
  userWriteSchema,
} from "@/lib/validators";
import { touch } from "../revalidate";

export async function createUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("users.write");
  const parsed = userWriteSchema.safeParse({
    name: formString(formData, "name"),
    email: formString(formData, "email").toLowerCase(),
    roleId: formString(formData, "roleId"),
    title: formString(formData, "title"),
    phone: formString(formData, "phone"),
    timezone: formString(formData, "timezone"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const password = passwordSchema.safeParse(formString(formData, "password"));
  if (!password.success) return { error: issue(password.error) };
  const role = await prisma.role.findUnique({ where: { id: parsed.data.roleId } });
  if (!role) return { error: "Choose a role that exists." };
  if (ctx.role !== "ADMIN" && role.name === "ADMIN") return { error: "Only an admin can assign the admin role." };

  try {
    const user = await prisma.user.create({
      data: { ...parsed.data, passwordHash: await hashPassword(password.data), notifyHighScore: true },
    });
    await writeAudit({ userId: ctx.user.id, action: "user.create", entity: "User", entityId: user.id });
  } catch (error) {
    const message = prismaMessage(error, "An account with that email already exists.");
    if (message) return { error: message };
    throw error;
  }
  touch(["/admin/users"]);
  redirect("/admin/users?ok=saved");
}

export async function updateUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("users.write");
  const id = formString(formData, "id");
  const parsed = userWriteSchema.safeParse({
    name: formString(formData, "name"),
    email: formString(formData, "email").toLowerCase(),
    roleId: formString(formData, "roleId"),
    title: formString(formData, "title"),
    phone: formString(formData, "phone"),
    timezone: formString(formData, "timezone"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  const role = await prisma.role.findUnique({ where: { id: parsed.data.roleId } });
  if (!existing || !role) return { error: "That account could not be updated." };
  if (ctx.role !== "ADMIN" && (existing.role.name === "ADMIN" || role.name === "ADMIN")) {
    return { error: "Only an admin can change an admin account." };
  }
  if (existing.role.name === "ADMIN" && role.name !== "ADMIN") {
    const admins = await prisma.user.count({ where: { role: { name: "ADMIN" } } });
    if (admins <= 1) return { error: "Keep at least one admin on the workspace." };
  }

  const password = formString(formData, "password");
  let passwordHash = existing.passwordHash;
  if (password) {
    const parsedPassword = passwordSchema.safeParse(password);
    if (!parsedPassword.success) return { error: issue(parsedPassword.error) };
    passwordHash = await hashPassword(parsedPassword.data);
  }

  try {
    await prisma.user.update({
      where: { id },
      data: {
        ...parsed.data,
        passwordHash,
        notifyHighScore: formData.get("notifyHighScore") === "on",
      },
    });
  } catch (error) {
    const message = prismaMessage(error, "An account with that email already exists.");
    if (message) return { error: message };
    throw error;
  }

  if (ctx.user.id === id) await setSession({ sub: id, email: parsed.data.email, role: role.name });
  await writeAudit({ userId: ctx.user.id, action: "user.update", entity: "User", entityId: id });
  touch(["/admin/users", `/admin/users/${id}`, "/profile"]);
  return { ok: "User saved." };
}

export async function deleteUser(formData: FormData) {
  const ctx = await requirePermission("users.delete");
  const id = formString(formData, "id");
  if (id === ctx.user.id) redirect("/admin/users?error=missing");
  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!existing) redirect("/admin/users?error=missing");
  if (existing.role.name === "ADMIN") {
    const admins = await prisma.user.count({ where: { role: { name: "ADMIN" } } });
    if (admins <= 1) redirect("/admin/users?error=missing");
  }
  await prisma.user.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "user.delete", entity: "User", entityId: id });
  touch(["/admin/users"]);
  redirect("/admin/users?ok=deleted");
}

export async function createRole(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("roles.write");
  const parsed = roleSchema.safeParse({
    name: formString(formData, "name").toUpperCase(),
    description: formString(formData, "description"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const ids = formData.getAll("permissionId").filter((value): value is string => typeof value === "string");
  try {
    const role = await prisma.role.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        permissions: { create: ids.map((permissionId) => ({ permissionId })) },
      },
    });
    await writeAudit({ userId: ctx.user.id, action: "role.create", entity: "Role", entityId: role.id });
  } catch (error) {
    const message = prismaMessage(error, "A role with that name already exists.");
    if (message) return { error: message };
    throw error;
  }
  touch(["/admin/roles"]);
  redirect("/admin/roles?ok=saved");
}

export async function updateRole(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("roles.write");
  const id = formString(formData, "id");
  const description = formString(formData, "description");
  if (description.length < 4) return { error: "Describe the role." };
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) return { error: "That role is gone." };
  const ids = formData.getAll("permissionId").filter((value): value is string => typeof value === "string");
  const permissions = await prisma.permission.findMany({ where: { id: { in: ids } } });
  if (role.name === "ADMIN") {
    const keys = new Set(permissions.map((permission) => permission.key));
    for (const required of ["admin.access", "users.delete", "roles.write", "settings.write"]) {
      if (!keys.has(required)) return { error: `The admin role must keep ${required}.` };
    }
  }
  await prisma.rolePermission.deleteMany({ where: { roleId: id } });
  if (permissions.length) {
    await prisma.rolePermission.createMany({
      data: permissions.map((permission) => ({ roleId: id, permissionId: permission.id })),
    });
  }
  await prisma.role.update({ where: { id }, data: { description } });
  await writeAudit({ userId: ctx.user.id, action: "role.update", entity: "Role", entityId: id });
  touch(["/admin/roles", `/admin/roles/${id}`]);
  return { ok: "Role saved. People in this role should log in again if their menu looks stale." };
}

export async function deleteRole(formData: FormData) {
  const ctx = await requirePermission("roles.write");
  const id = formString(formData, "id");
  const role = await prisma.role.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
  if (!role) redirect("/admin/roles?error=missing");
  if (role.name === "ADMIN" || role.name === "STAFF" || role.name === "USER") redirect("/admin/roles?error=missing");
  if (role._count.users > 0) redirect("/admin/roles?error=in-use");
  await prisma.role.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "role.delete", entity: "Role", entityId: id });
  touch(["/admin/roles"]);
  redirect("/admin/roles?ok=deleted");
}

export async function saveWorkspaceSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("settings.write");
  const supportEmail = formString(formData, "supportEmail").toLowerCase();
  const workspaceName = formString(formData, "workspaceName");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) return { error: "Enter a valid support email." };
  if (workspaceName.length < 2) return { error: "Name the workspace." };
  await upsertSetting("aiScoringEnabled", formData.get("aiScoringEnabled") === "true" ? "true" : "false");
  await upsertSetting("aiDraftsEnabled", formData.get("aiDraftsEnabled") === "true" ? "true" : "false");
  await upsertSetting("supportEmail", supportEmail);
  await upsertSetting("workspaceName", workspaceName);
  await writeAudit({ userId: ctx.user.id, action: "settings.update", entity: "Setting", entityId: "flags" });
  touch(["/admin/settings", "/settings", "/leads", "/dashboard"]);
  const flags = await getFlags();
  return {
    ok: `Settings saved. Scores are ${flags.aiScoringEnabled ? "visible" : "hidden"} and drafts are ${flags.aiDraftsEnabled ? "available" : "hidden"}.`,
  };
}

export async function saveBlog(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("blog.write");
  const id = formString(formData, "id");
  const parsed = blogSchema.safeParse({
    title: formString(formData, "title"),
    slug: formString(formData, "slug").toLowerCase(),
    excerpt: formString(formData, "excerpt"),
    content: formString(formData, "content"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const published = formData.get("published") === "on";
  try {
    if (id) {
      await prisma.blogPost.update({
        where: { id },
        data: { ...parsed.data, published, publishedAt: published ? new Date() : undefined },
      });
      await writeAudit({ userId: ctx.user.id, action: "blog.update", entity: "BlogPost", entityId: id });
      touch(["/admin/blog", `/admin/blog/${id}`, "/blog", `/blog/${parsed.data.slug}`]);
      return { ok: "Post saved." };
    }
    const post = await prisma.blogPost.create({
      data: { ...parsed.data, published, authorId: ctx.user.id },
    });
    await writeAudit({ userId: ctx.user.id, action: "blog.create", entity: "BlogPost", entityId: post.id });
    touch(["/admin/blog", "/blog"]);
    redirect(`/admin/blog/${post.id}`);
  } catch (error) {
    const message = prismaMessage(error, "That slug is already used.");
    if (message) return { error: message };
    throw error;
  }
}

export async function deleteBlog(formData: FormData) {
  const ctx = await requirePermission("blog.write");
  const id = formString(formData, "id");
  await prisma.blogPost.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "blog.delete", entity: "BlogPost", entityId: id });
  touch(["/admin/blog", "/blog"]);
  redirect("/admin/blog?ok=deleted");
}

export async function saveMedia(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("media.write");
  const parsed = mediaSchema.safeParse({
    filename: formString(formData, "filename"),
    mimeType: formString(formData, "mimeType"),
    sizeBytes: Number(formString(formData, "sizeBytes")),
    alt: formString(formData, "alt"),
    url: formString(formData, "url"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const asset = await prisma.mediaAsset.create({ data: parsed.data });
  await writeAudit({ userId: ctx.user.id, action: "media.create", entity: "MediaAsset", entityId: asset.id });
  touch(["/admin/media"]);
  return { ok: "Media record saved." };
}

export async function deleteMedia(formData: FormData) {
  const ctx = await requirePermission("media.write");
  const id = formString(formData, "id");
  await prisma.mediaAsset.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "media.delete", entity: "MediaAsset", entityId: id });
  touch(["/admin/media"]);
  redirect("/admin/media?ok=deleted");
}

export async function saveTestimonial(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("testimonials.write");
  const id = formString(formData, "id");
  const parsed = testimonialSchema.safeParse({
    quote: formString(formData, "quote"),
    author: formString(formData, "author"),
    title: formString(formData, "title"),
    company: formString(formData, "company"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const featured = formData.get("featured") === "on";
  if (id) {
    await prisma.testimonial.update({ where: { id }, data: { ...parsed.data, featured } });
    await writeAudit({ userId: ctx.user.id, action: "testimonial.update", entity: "Testimonial", entityId: id });
  } else {
    const row = await prisma.testimonial.create({ data: { ...parsed.data, featured } });
    await writeAudit({ userId: ctx.user.id, action: "testimonial.create", entity: "Testimonial", entityId: row.id });
  }
  touch(["/admin/testimonials", "/"]);
  return { ok: "Testimonial saved." };
}

export async function deleteTestimonial(formData: FormData) {
  const ctx = await requirePermission("testimonials.write");
  const id = formString(formData, "id");
  await prisma.testimonial.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "testimonial.delete", entity: "Testimonial", entityId: id });
  touch(["/admin/testimonials", "/"]);
  redirect("/admin/testimonials?ok=deleted");
}

export async function savePricing(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("pricing.write");
  const id = formString(formData, "id");
  const parsed = pricingSchema.safeParse({
    name: formString(formData, "name"),
    priceMonthly: Number(formString(formData, "priceMonthly")),
    description: formString(formData, "description"),
    sortOrder: Number(formString(formData, "sortOrder") || "0"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const features = formString(formData, "features")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (features.length === 0) return { error: "Add at least one feature, one per line." };
  const data = { ...parsed.data, features: JSON.stringify(features), highlighted: formData.get("highlighted") === "on" };
  if (id) {
    await prisma.pricingPlan.update({ where: { id }, data });
    await writeAudit({ userId: ctx.user.id, action: "pricing.update", entity: "PricingPlan", entityId: id });
  } else {
    const row = await prisma.pricingPlan.create({ data });
    await writeAudit({ userId: ctx.user.id, action: "pricing.create", entity: "PricingPlan", entityId: row.id });
  }
  touch(["/admin/pricing", "/pricing", "/"]);
  return { ok: "Plan saved." };
}

export async function deletePricing(formData: FormData) {
  const ctx = await requirePermission("pricing.write");
  const count = await prisma.pricingPlan.count();
  if (count <= 1) redirect("/admin/pricing?error=in-use");
  const id = formString(formData, "id");
  await prisma.pricingPlan.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "pricing.delete", entity: "PricingPlan", entityId: id });
  touch(["/admin/pricing", "/pricing"]);
  redirect("/admin/pricing?ok=deleted");
}

export async function createNotification(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("notifications.write");
  const parsed = notificationSchema.safeParse({
    userId: formString(formData, "userId"),
    title: formString(formData, "title"),
    body: formString(formData, "body"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const user = await prisma.user.findUnique({ where: { id: parsed.data.userId } });
  if (!user) return { error: "Choose a person who still has an account." };
  const note = await prisma.notification.create({ data: parsed.data });
  await writeAudit({ userId: ctx.user.id, action: "notification.create", entity: "Notification", entityId: note.id });
  touch(["/admin/notifications", "/notifications"]);
  return { ok: "Notification sent." };
}

export async function deleteNotification(formData: FormData) {
  const ctx = await requirePermission("notifications.write");
  const id = formString(formData, "id");
  await prisma.notification.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "notification.delete", entity: "Notification", entityId: id });
  touch(["/admin/notifications", "/notifications"]);
  redirect("/admin/notifications?ok=deleted");
}

export async function deleteMessage(formData: FormData) {
  const ctx = await requirePermission("messages.read");
  const id = formString(formData, "id");
  await prisma.contactMessage.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "message.delete", entity: "ContactMessage", entityId: id });
  touch(["/admin/messages"]);
  redirect("/admin/messages?ok=deleted");
}

export async function saveNoteAdmin(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("notes.write");
  const leadId = formString(formData, "leadId");
  const body = formString(formData, "body");
  if (body.length < 2) return { error: "Write the note before saving." };
  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead) return { error: "Choose a lead that still exists." };
  const note = await prisma.researchNote.create({ data: { leadId, body, authorId: ctx.user.id } });
  await writeAudit({ userId: ctx.user.id, action: "note.create", entity: "ResearchNote", entityId: note.id });
  touch(["/admin/notes", `/leads/${leadId}`]);
  return { ok: "Note added." };
}
