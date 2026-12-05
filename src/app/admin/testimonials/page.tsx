import type { Metadata } from "next";
import { deleteTestimonial, saveTestimonial } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { CheckField, Field, Flash, PageHeader, TextArea } from "@/components/ui";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Testimonials" };

export default async function TestimonialsPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requirePermission("testimonials.write");
  const query = await searchParams;
  const rows = await prisma.testimonial.findMany({ orderBy: { author: "asc" } });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Site" title="Testimonials" description="Featured quotes appear on the home page." />
      <Flash ok={query.ok} />
      <section className="card p-5">
        <h2 className="mb-4 font-serif text-2xl">New testimonial</h2>
        <ActionForm action={saveTestimonial} submitLabel="Save testimonial">
          <TextArea label="Quote" name="quote" required rows={4} maxLength={600} />
          <Field label="Author" name="author" required />
          <Field label="Title" name="title" required />
          <Field label="Company" name="company" required />
          <CheckField label="Featured on the home page" name="featured" defaultChecked />
        </ActionForm>
      </section>
      {rows.map((row) => (
        <details key={row.id} className="card p-4">
          <summary>{row.author} · {row.company}</summary>
          <div className="mt-4">
            <ActionForm action={saveTestimonial} submitLabel="Save changes">
              <input type="hidden" name="id" value={row.id} />
              <TextArea label="Quote" name="quote" defaultValue={row.quote} required rows={4} />
              <Field label="Author" name="author" defaultValue={row.author} required />
              <Field label="Title" name="title" defaultValue={row.title} required />
              <Field label="Company" name="company" defaultValue={row.company} required />
              <CheckField label="Featured" name="featured" defaultChecked={row.featured} />
            </ActionForm>
            <div className="mt-3">
              <ConfirmForm action={deleteTestimonial} message="Delete this testimonial?" label="Delete" hidden={{ id: row.id }} />
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}
