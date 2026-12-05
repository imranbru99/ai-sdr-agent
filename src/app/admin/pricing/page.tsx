import type { Metadata } from "next";
import { deletePricing, savePricing } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { CheckField, Field, Flash, PageHeader, TextArea } from "@/components/ui";
import { parseFeatures } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Pricing" };

export default async function PricingAdminPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("pricing.write");
  const query = await searchParams;
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Site" title="Pricing plans" description="The public pricing page reads these rows. Keep at least one plan." />
      <Flash ok={query.ok} error={query.error} />
      <section className="card p-5">
        <h2 className="mb-4 font-serif text-2xl">New plan</h2>
        <ActionForm action={savePricing} submitLabel="Save plan">
          <Field label="Name" name="name" required />
          <Field label="Monthly price" name="priceMonthly" type="number" min={0} required />
          <Field label="Sort order" name="sortOrder" type="number" min={0} defaultValue={plans.length + 1} />
          <TextArea label="Description" name="description" required rows={3} />
          <TextArea label="Features" name="features" required rows={4} hint="One feature per line." />
          <CheckField label="Highlight this plan" name="highlighted" />
        </ActionForm>
      </section>
      {plans.map((plan) => (
        <details key={plan.id} className="card p-4">
          <summary>{plan.name} · ${plan.priceMonthly}</summary>
          <div className="mt-4">
            <ActionForm action={savePricing} submitLabel="Save changes">
              <input type="hidden" name="id" value={plan.id} />
              <Field label="Name" name="name" defaultValue={plan.name} required />
              <Field label="Monthly price" name="priceMonthly" type="number" min={0} defaultValue={plan.priceMonthly} required />
              <Field label="Sort order" name="sortOrder" type="number" min={0} defaultValue={plan.sortOrder} />
              <TextArea label="Description" name="description" defaultValue={plan.description} required rows={3} />
              <TextArea label="Features" name="features" defaultValue={parseFeatures(plan.features).join("\n")} required rows={5} />
              <CheckField label="Highlighted" name="highlighted" defaultChecked={plan.highlighted} />
            </ActionForm>
            <div className="mt-3">
              <ConfirmForm action={deletePricing} message={`Delete the ${plan.name} plan?`} label="Delete plan" hidden={{ id: plan.id }} />
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}
