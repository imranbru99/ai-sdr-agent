import type { Metadata } from "next";
import { saveWorkspaceSettings } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { CheckField, Field, PageHeader } from "@/components/ui";
import { getFlags } from "@/lib/flags";
import { requirePermission } from "@/lib/guard";

export const metadata: Metadata = { title: "Workspace settings" };

export default async function AdminSettingsPage() {
  await requirePermission("settings.write");
  const flags = await getFlags();
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Flags" title="Workspace settings" description="Turning a flag off hides the score badge or the draft button. Stored scores and drafts remain." />
      <section className="card max-w-xl p-5">
        <ActionForm action={saveWorkspaceSettings} submitLabel="Save settings">
          <Field label="Workspace name" name="workspaceName" defaultValue={flags.workspaceName} required />
          <Field label="Support email" name="supportEmail" type="email" defaultValue={flags.supportEmail} required />
          <CheckField label="Show lead scores (aiScoringEnabled)" name="aiScoringEnabled" value="true" defaultChecked={flags.aiScoringEnabled} />
          <CheckField label="Allow first-touch drafts (aiDraftsEnabled)" name="aiDraftsEnabled" value="true" defaultChecked={flags.aiDraftsEnabled} />
        </ActionForm>
      </section>
    </div>
  );
}
