import type { Metadata } from "next";
import { changePassword, saveProfile } from "@/server/actions/profile";
import { ActionForm } from "@/components/action-form";
import { Field, PageHeader, SelectField } from "@/components/ui";
import { TIMEZONES } from "@/lib/constants";
import { requireUser } from "@/lib/guard";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const ctx = await requireUser();
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="You" title="Profile" description="Your name is signed at the bottom of first-touch drafts." />
      <section className="card p-5">
        <ActionForm action={saveProfile} submitLabel="Save profile">
          <Field label="Name" name="name" defaultValue={ctx.user.name} required maxLength={80} />
          <Field label="Title" name="title" defaultValue={ctx.user.title} maxLength={120} />
          <Field label="Phone" name="phone" defaultValue={ctx.user.phone} maxLength={40} />
          <SelectField label="Timezone" name="timezone" defaultValue={ctx.user.timezone}>
            {TIMEZONES.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </SelectField>
          <p className="text-sm text-muted">Email: {ctx.user.email}. Role: {ctx.role}. Role changes apply fully on the next login.</p>
        </ActionForm>
      </section>
      <section className="card p-5">
        <h2 className="mb-4 font-serif text-2xl">Password</h2>
        <ActionForm action={changePassword} submitLabel="Update password">
          <Field label="Current password" name="current" type="password" autoComplete="current-password" required />
          <Field label="New password" name="next" type="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters, with a letter and a number." />
        </ActionForm>
      </section>
    </div>
  );
}
