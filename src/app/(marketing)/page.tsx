import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { HorizontalBars } from "@/components/charts";
import { parseFeatures } from "@/lib/format";
import { pipelineCounts } from "@/lib/metrics";
import { prisma } from "@/lib/prisma";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Research the account. Book the meeting.",
  description: "AI SDR Agent is the desk where a rep researches a lead, drafts the first email from the record, and books the meeting.",
};

export default async function HomePage() {
  const [testimonials, plans, pipeline] = await Promise.all([
    prisma.testimonial.findMany({ where: { featured: true }, orderBy: { author: "asc" }, take: 3 }),
    prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" }, take: 3 }),
    pipelineCounts(),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: site.name,
        url: site.url,
        email: "hello@sdragent.test",
      },
      {
        "@type": "SoftwareApplication",
        name: site.name,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        description: site.description,
        offers: plans.map((plan) => ({
          "@type": "Offer",
          name: plan.name,
          price: plan.priceMonthly,
          priceCurrency: "USD",
          url: `${site.url}/pricing`,
        })),
      },
    ],
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <JsonLd data={jsonLd} />
      <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-copper">Sales development workspace</p>
          <h1 className="mt-3 font-serif text-4xl leading-tight md:text-6xl">The desk where a rep researches the account, writes the first note, and books the meeting.</h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            AI SDR Agent keeps companies, leads, sequences, and meetings in one place. Scores and first-touch drafts are computed on this server today. A job queue is ready when you want a model in the loop later.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a className="btn btn-primary" href="/register">
              Create a login
            </a>
            <a className="btn btn-secondary" href="/features">
              See the desk
            </a>
          </div>
        </div>
        <aside className="card p-5" aria-label="Sample lead card">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">Live pipeline</p>
          <h2 className="mt-2 font-serif text-2xl">Leads by stage</h2>
          <HorizontalBars label="Leads by status" items={pipeline} />
          <a className="btn btn-secondary mt-2" href="/login">
            Open the workspace
          </a>
        </aside>
      </section>
      <section className="mt-16 grid gap-4 md:grid-cols-3">
        {[
          ["Research", "Open the company, read the pain point, and leave a note the next rep can trust."],
          ["Write", "Draft the first email from the title, company, and pain point already on the lead."],
          ["Book", "Put a meeting on the lead and move the stage when the conversation is real."],
        ].map(([title, body]) => (
          <article key={title} className="card p-5">
            <h2 className="font-serif text-2xl">{title}</h2>
            <p className="mt-2 text-muted">{body}</p>
          </article>
        ))}
      </section>
      <section className="mt-16">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-serif text-3xl">Plans for a pod, not a procurement novel</h2>
          <a className="text-sm font-semibold underline-offset-2 hover:underline" href="/pricing">
            Compare plans
          </a>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {plans.map((plan) => (
            <article key={plan.id} className="card p-5">
              <h3 className="font-serif text-2xl">{plan.name}</h3>
              <p className="mt-2 text-3xl font-semibold">${plan.priceMonthly}<span className="text-base font-normal text-muted"> / user / month</span></p>
              <p className="mt-2 text-sm text-muted">{plan.description}</p>
              <ul className="mt-3 grid gap-1 text-sm">
                {parseFeatures(plan.features).slice(0, 3).map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
      {testimonials.length > 0 ? (
        <section className="mt-16 grid gap-4 md:grid-cols-3">
          {testimonials.map((item) => (
            <blockquote key={item.id} className="card p-5">
              <p>“{item.quote}”</p>
              <footer className="mt-4 text-sm text-muted">
                {item.author}, {item.title}, {item.company}
              </footer>
            </blockquote>
          ))}
        </section>
      ) : null}
    </div>
  );
}
