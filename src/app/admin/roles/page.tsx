import type { Metadata } from "next";
import { createRole } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { Field, Flash, PageHeader, TextArea } from "@/components/ui";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Roles" };

export default async function RolesPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const ctx = await requirePermission("roles.read");
  const query = await searchParams;
  const [roles, permissions] = await Promise.all([
    prisma.role.findMany({ include: { _count: { select: { users: true } } }, orderBy: { name: "asc" } }),
    prisma.permission.findMany({ orderBy: { key: "asc" } }),
  ]);
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Access" title="Roles" description="ADMIN, STAFF, and USER stay in place. Custom roles can be added and removed when nobody is assigned." />
      <Flash ok={query.ok} error={query.error} />
      <ul className="grid gap-3">
        {roles.map((role) => (
          <li key={role.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <h2 className="font-semibold">{role.name}</h2>
              <p className="text-sm text-muted">{role.description}</p>
              <p className="text-xs text-muted">{role._count.users} people</p>
            </div>
            <a className="btn btn-secondary" href={`/admin/roles/${role.id}`}>Review</a>
          </li>
        ))}
      </ul>
      {ctx.permissions.has("roles.write") ? (
        <section className="card p-5">
          <h2 className="mb-4 font-serif text-2xl">New role</h2>
          <ActionForm action={createRole} submitLabel="Create role">
            <Field label="Name" name="name" required hint="Uppercase, for example PARTNER." maxLength={31} />
            <TextArea label="Description" name="description" required maxLength={240} rows={3} />
            <fieldset className="grid gap-2">
              <legend className="text-sm font-semibold">Permissions</legend>
              {permissions.map((permission) => (
                <label key={permission.id} className="flex gap-2 text-sm">
                  <input type="checkbox" name="permissionId" value={permission.id} />
                  <span><strong>{permission.key}</strong> — {permission.description}</span>
                </label>
              ))}
            </fieldset>
          </ActionForm>
        </section>
      ) : (
        <p className="text-sm text-muted">Your role can review permissions but cannot change them.</p>
      )}
    </div>
  );
}
