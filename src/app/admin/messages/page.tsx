import type { Metadata } from "next";
import { deleteMessage } from "@/server/actions/admin";
import { ConfirmForm } from "@/components/confirm-form";
import { Flash, PageHeader } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Contact inbox" };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requirePermission("messages.read");
  const query = await searchParams;
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Site" title="Contact inbox" description="Messages from the public contact form. Deleting one removes it from this server." />
      <Flash ok={query.ok} />
      {messages.length === 0 ? <p className="text-sm text-muted">No messages yet.</p> : null}
      <ul className="grid gap-3">
        {messages.map((message) => (
          <li key={message.id} className="card p-4">
            <p className="text-sm text-muted">{formatWhen(message.createdAt)}{message.plan ? ` · ${message.plan}` : ""}</p>
            <h2 className="font-semibold">{message.name} · {message.email}</h2>
            {message.company ? <p className="text-sm">{message.company}</p> : null}
            <p className="mt-2 whitespace-pre-wrap">{message.message}</p>
            <div className="mt-3">
              <ConfirmForm action={deleteMessage} message="Delete this message?" label="Delete" hidden={{ id: message.id }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
