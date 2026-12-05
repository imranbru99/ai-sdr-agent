import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteUser, updateUser } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { CheckField, Field, PageHeader, SelectField } from "@/components/ui";
import { ConfirmForm } from "@/components/confirm-form";
import { TIMEZONES } from "@/lib/constants";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Edit user" };

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requirePermission("users.read");
  const { id } = await params;
  const [user, roles] = await Promise.all([
    prisma.user.findUnique({ where: { id }, include: { role: true } }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!user) notFound();
  const canEdit = ctx.permissions.has("users.write") && (ctx.role === "ADMIN" || user.role.name !== "ADMIN");
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Access" title={user.name} description={`${user.email} · ${user.role.name}`} />
      {canEdit ? (
        <section className="card p-5">
          <ActionForm action={updateUser} submitLabel="Save user">
            <input type="hidden" name="id" value={user.id} />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Name" name="name" defaultValue={user.name} required />
              <Field label="Email" name="email" type="email" defaultValue={user.email} required />
              <Field label="Title" name="title" defaultValue={user.title} />
              <Field label="Phone" name="phone" defaultValue={user.phone} />
              <SelectField label="Role" name="roleId" defaultValue={user.roleId}>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>{role.name}</option>
                ))}
              </SelectField>
              <SelectField label="Timezone" name="timezone" defaultValue={user.timezone}>
                {TIMEZONES.map((zone) => (
                  <option key={zone} value={zone}>{zone}</option>
                ))}
              </SelectField>
              <Field label="New password" name="password" type="password" autoComplete="new-password" hint="Leave blank to keep the current password." />
            </div>
            <CheckField label="Notify this person when a lead scores 80 or higher" name="notifyHighScore" defaultChecked={user.notifyHighScore} />
          </ActionForm>
        </section>
      ) : (
        <p className="text-sm text-muted">You can review this account. Changing an admin requires the admin role.</p>
      )}
      {ctx.permissions.has("users.delete") && ctx.user.id !== user.id ? (
        <ConfirmForm action={deleteUser} message={`Delete ${user.name}? Their notes stay, with the author cleared.`} label="Delete user" hidden={{ id: user.id }} />
      ) : null}
    </div>
  );
}
