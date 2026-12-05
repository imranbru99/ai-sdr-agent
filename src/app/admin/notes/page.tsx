import type { Metadata } from "next";
import { saveNoteAdmin } from "@/server/actions/admin";
import { deleteNote } from "@/server/actions/leads";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { Flash, PageHeader, SelectField, TextArea } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Notes" };

export default async function NotesPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("notes.write");
  const query = await searchParams;
  const [notes, leads] = await Promise.all([
    prisma.researchNote.findMany({ include: { lead: true, author: true }, orderBy: { createdAt: "desc" } }),
    prisma.lead.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Research" title="Notes" description="Research notes stay attached to the lead after the author leaves." />
      <Flash ok={query.ok} error={query.error} />
      <section className="card p-5">
        <ActionForm action={saveNoteAdmin} submitLabel="Add note">
          <SelectField label="Lead" name="leadId" required>
            {leads.map((lead) => (
              <option key={lead.id} value={lead.id}>{lead.name}</option>
            ))}
          </SelectField>
          <TextArea label="Note" name="body" required rows={4} maxLength={4000} />
        </ActionForm>
      </section>
      <ul className="grid gap-3">
        {notes.map((note) => (
          <li key={note.id} className="card p-4">
            <p className="text-sm text-muted">{note.lead.name} · {note.author?.name ?? "Former teammate"} · {formatWhen(note.createdAt)}</p>
            <p className="mt-2 whitespace-pre-wrap">{note.body}</p>
            <div className="mt-3">
              <ConfirmForm action={deleteNote} message="Delete this note?" label="Delete" hidden={{ id: note.id, returnTo: "admin" }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
