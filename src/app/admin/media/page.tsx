import type { Metadata } from "next";
import { deleteMedia, saveMedia } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { Field, Flash, PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Media" };

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requirePermission("media.write");
  const query = await searchParams;
  const assets = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Site" title="Media metadata" description="Records point at a path or https URL. This desk stores the description, not a remote file host." />
      <Flash ok={query.ok} />
      <section className="card p-5">
        <ActionForm action={saveMedia} submitLabel="Save media record">
          <Field label="File name" name="filename" required />
          <Field label="Mime type" name="mimeType" required placeholder="image/svg+xml" />
          <Field label="Size in bytes" name="sizeBytes" type="number" required min={1} />
          <Field label="Alt text" name="alt" maxLength={180} />
          <Field label="URL" name="url" required hint="A site path such as /media/pipeline-desk.svg or an https URL." />
        </ActionForm>
      </section>
      <ul className="grid gap-4 md:grid-cols-2">
        {assets.map((asset) => (
          <li key={asset.id} className="card p-4">
            {asset.mimeType.startsWith("image/") ? (
              // Local and remote metadata URLs are not known to the image optimizer.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={asset.url} alt={asset.alt || asset.filename} className="mb-3 h-28 w-full rounded-xl border border-line object-contain bg-paper" />
            ) : null}
            <h2 className="font-semibold">{asset.filename}</h2>
            <p className="text-sm text-muted">{asset.mimeType} · {asset.sizeBytes} bytes · {formatDate(asset.createdAt)}</p>
            <p className="text-sm">{asset.alt}</p>
            <p className="text-sm"><a href={asset.url}>{asset.url}</a></p>
            <div className="mt-3">
              <ConfirmForm action={deleteMedia} message="Delete this media record?" label="Delete" hidden={{ id: asset.id }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
