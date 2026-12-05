import type { Metadata } from "next";
import { createNotification, deleteNotification } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { Field, Flash, PageHeader, SelectField, TextArea } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Notifications" };

export default async function AdminNotificationsPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requirePermission("notifications.write");
  const query = await searchParams;
  const [notes, users] = await Promise.all([
    prisma.notification.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Inbox" title="Notifications" description="Send a note to one person. High-score alerts are created by the job processor." />
      <Flash ok={query.ok} />
      <section className="card p-5">
        <ActionForm action={createNotification} submitLabel="Send notification">
          <SelectField label="Person" name="userId" required>
            {users.map((user) => (
              <option key={user.id} value={user.id}>{user.name}</option>
            ))}
          </SelectField>
          <Field label="Title" name="title" required maxLength={140} />
          <TextArea label="Body" name="body" required rows={3} maxLength={1000} />
        </ActionForm>
      </section>
      <ul className="grid gap-3">
        {notes.map((note) => (
          <li key={note.id} className="card p-4">
            <p className="text-sm text-muted">{note.user.name} · {note.read ? "Read" : "Unread"} · {formatWhen(note.createdAt)}</p>
            <h2 className="font-semibold">{note.title}</h2>
            <p className="text-sm">{note.body}</p>
            <div className="mt-3">
              <ConfirmForm action={deleteNotification} message="Delete this notification?" label="Delete" hidden={{ id: note.id }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
