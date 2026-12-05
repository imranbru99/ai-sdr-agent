import type { Metadata } from "next";
import { markAllNotifications, markNotification } from "@/server/actions/profile";
import { Flash, PageHeader } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requireUser } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const ctx = await requireUser();
  const query = await searchParams;
  const notes = await prisma.notification.findMany({ where: { userId: ctx.user.id }, orderBy: { createdAt: "desc" } });
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="High-score alerts land here after the job queue runs."
        action={
          notes.some((note) => !note.read) ? (
            <form action={markAllNotifications}>
              <button className="btn btn-secondary" type="submit">
                Mark all read
              </button>
            </form>
          ) : null
        }
      />
      <Flash ok={query.ok} />
      {notes.length === 0 ? <p className="text-sm text-muted">No notifications yet.</p> : null}
      <ul className="grid gap-3">
        {notes.map((note) => (
          <li key={note.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">{note.title}</h2>
                <p className="mt-1 text-sm">{note.body}</p>
                <p className="mt-2 text-xs text-muted">{formatWhen(note.createdAt)} · {note.read ? "Read" : "Unread"}</p>
              </div>
              {note.read ? null : (
                <form action={markNotification}>
                  <input type="hidden" name="id" value={note.id} />
                  <button className="btn btn-secondary btn-small" type="submit">
                    Mark read
                  </button>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
