import type { Metadata } from "next";
import { parseFeatures } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Scout, Desk, and Floor plans for a sales development team. This build does not charge a card.",
};

export default async function PricingPage() {
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">Pricing</p>
      <h1 className="mt-2 max-w-3xl font-serif text-4xl md:text-5xl">Three plans. No checkout on this server.</h1>
      <p className="mt-4 max-w-2xl text-muted">
        Prices are list prices for an annual agreement, shown per user per month. This build stores the request in the contact inbox. It does not charge a card.
      </p>
      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        {plans.map((plan) => (
          <article key={plan.id} className={`card p-6 ${plan.highlighted ? "ring-2 ring-pine" : ""}`}>
            {plan.highlighted ? <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">Most teams</p> : null}
            <h2 className="mt-1 font-serif text-3xl">{plan.name}</h2>
            <p className="mt-3 text-4xl font-semibold">
              ${plan.priceMonthly}
              <span className="text-base font-normal text-muted"> / user / month</span>
            </p>
            <p className="mt-3 text-muted">{plan.description}</p>
            <ul className="mt-4 grid gap-2 text-sm">
              {parseFeatures(plan.features).map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-2">
              <a className="btn btn-primary" href={`/contact?plan=${encodeURIComponent(plan.name)}`}>
                Ask about {plan.name}
              </a>
              <a className="btn btn-secondary" href="/register">
                Create a login
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
