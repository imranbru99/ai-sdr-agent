import type { Metadata } from "next";
import { savePreferences } from "@/server/actions/profile";
import { ActionForm } from "@/components/action-form";
import { CheckField, PageHeader, SelectField } from "@/components/ui";
import { TIMEZONES } from "@/lib/constants";
import { getFlags } from "@/lib/flags";
import { requireUser } from "@/lib/guard";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [ctx, flags] = await Promise.all([requireUser(), getFlags()]);
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="You" title="Settings" description="Notification preference for high-score leads, plus the workspace flags an admin controls." />
      <section className="card p-5">
        <ActionForm action={savePreferences} submitLabel="Save settings">
          <SelectField label="Timezone" name="timezone" defaultValue={ctx.user.timezone}>
            {TIMEZONES.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </SelectField>
          <CheckField label="Notify me when a lead scores 80 or higher" name="notifyHighScore" defaultChecked={ctx.user.notifyHighScore} />
        </ActionForm>
      </section>
      <section className="card p-5 text-sm">
        <h2 className="font-serif text-2xl">Workspace flags</h2>
        <p className="mt-2">Lead scores are {flags.aiScoringEnabled ? "visible" : "hidden"}.</p>
        <p>First-touch drafts are {flags.aiDraftsEnabled ? "available" : "hidden"}.</p>
        <p className="mt-2 text-muted">Support mail for this workspace is {flags.supportEmail}.</p>
        {ctx.permissions.has("settings.write") ? (
          <a className="btn btn-secondary mt-4" href="/admin/settings">
            Edit flags
          </a>
        ) : (
          <p className="mt-3 text-muted">An admin changes these flags for the whole desk.</p>
        )}
      </section>
    </div>
  );
}
