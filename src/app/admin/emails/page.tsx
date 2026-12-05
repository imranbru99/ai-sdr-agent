import type { Metadata } from "next";
import { deleteEmail, saveEmail } from "@/server/actions/leads";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { Field, Flash, PageHeader, SelectField, TextArea } from "@/components/ui";
import { EMAIL_STATUSES, labelOf } from "@/lib/constants";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Emails" };

export default async function EmailsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("emails.write");
  const query = await searchParams;
  const [emails, leads] = await Promise.all([
    prisma.outreachEmail.findMany({ include: { lead: true }, orderBy: { updatedAt: "desc" } }),
    prisma.lead.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Outreach" title="Emails" description="Create, edit, and remove outreach stored on a lead. Nothing is sent from this server." />
      <Flash ok={query.ok} error={query.error} />
      <section className="card p-5">
        <h2 className="mb-4 font-serif text-2xl">New email</h2>
        <ActionForm action={saveEmail} submitLabel="Save email">
          <SelectField label="Lead" name="leadId" required>
            {leads.map((lead) => (
              <option key={lead.id} value={lead.id}>{lead.name}</option>
            ))}
          </SelectField>
          <Field label="Subject" name="subject" required maxLength={180} />
          <TextArea label="Body" name="body" required rows={6} maxLength={8000} />
          <SelectField label="Status" name="status" defaultValue="draft">
            {EMAIL_STATUSES.map((status) => (
              <option key={status} value={status}>{labelOf(status)}</option>
            ))}
          </SelectField>
        </ActionForm>
      </section>
      <ul className="grid gap-3">
        {emails.map((email) => (
          <li key={email.id} className="card p-4">
            <p className="text-sm text-muted">{email.lead.name} · {labelOf(email.status)} · {formatWhen(email.updatedAt)}</p>
            <h2 className="font-semibold">{email.subject}</h2>
            <details className="mt-3">
              <summary>Edit</summary>
              <div className="mt-3">
                <ActionForm action={saveEmail} submitLabel="Save changes">
                  <input type="hidden" name="id" value={email.id} />
                  <SelectField label="Lead" name="leadId" defaultValue={email.leadId}>
                    {leads.map((lead) => (
                      <option key={lead.id} value={lead.id}>{lead.name}</option>
                    ))}
                  </SelectField>
                  <Field label="Subject" name="subject" defaultValue={email.subject} required />
                  <TextArea label="Body" name="body" defaultValue={email.body} required rows={6} />
                  <SelectField label="Status" name="status" defaultValue={email.status}>
                    {EMAIL_STATUSES.map((status) => (
                      <option key={status} value={status}>{labelOf(status)}</option>
                    ))}
                  </SelectField>
                </ActionForm>
              </div>
            </details>
            <div className="mt-3">
              <ConfirmForm action={deleteEmail} message="Delete this email?" label="Delete" hidden={{ id: email.id, returnTo: "admin" }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
