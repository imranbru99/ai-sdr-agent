import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteRole, updateRole } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { PageHeader, TextArea } from "@/components/ui";
import { SYSTEM_ROLES } from "@/lib/constants";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Edit role" };

export default async function RolePage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requirePermission("roles.read");
  const { id } = await params;
  const role = await prisma.role.findUnique({
    where: { id },
    include: { permissions: true, _count: { select: { users: true } } },
  });
  if (!role) notFound();
  const permissions = await prisma.permission.findMany({ orderBy: { key: "asc" } });
  const selected = new Set(role.permissions.map((row) => row.permissionId));
  const canWrite = ctx.permissions.has("roles.write");
  const system = SYSTEM_ROLES.includes(role.name as (typeof SYSTEM_ROLES)[number]);
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Access" title={role.name} description={`${role._count.users} people use this role.`} />
      {canWrite ? (
        <section className="card p-5">
          <ActionForm action={updateRole} submitLabel="Save role">
            <input type="hidden" name="id" value={role.id} />
            <TextArea label="Description" name="description" defaultValue={role.description} required rows={3} />
            <fieldset className="grid gap-2">
              <legend className="text-sm font-semibold">Permissions</legend>
              {permissions.map((permission) => (
                <label key={permission.id} className="flex gap-2 text-sm">
                  <input type="checkbox" name="permissionId" value={permission.id} defaultChecked={selected.has(permission.id)} />
                  <span><strong>{permission.key}</strong> — {permission.description}</span>
                </label>
              ))}
            </fieldset>
          </ActionForm>
        </section>
      ) : (
        <ul className="grid gap-2 text-sm">
          {permissions.filter((permission) => selected.has(permission.id)).map((permission) => (
            <li key={permission.id}><strong>{permission.key}</strong> — {permission.description}</li>
          ))}
        </ul>
      )}
      {canWrite && !system && role._count.users === 0 ? (
        <ConfirmForm action={deleteRole} message={`Delete the ${role.name} role?`} label="Delete role" hidden={{ id: role.id }} />
      ) : null}
    </div>
  );
}
