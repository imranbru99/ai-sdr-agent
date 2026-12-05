import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description: "Why AI SDR Agent keeps research, scoring, and first-touch drafts on the machine you run.",
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">About</p>
      <h1 className="mt-2 font-serif text-4xl md:text-5xl">Built for the hour before the first email, not for another dashboard nobody opens.</h1>
      <div className="prose-sdr">
        <p>
          Sales development still loses time between the account and the send button. The CRM has the title. A doc has the pain point. The sequence tool has a template that mentions neither. AI SDR Agent is the desk that holds those three things together.
        </p>
        <h2>Who it is for</h2>
        <p>
          Reps use it to research a lead, draft a first touch, and book a meeting. Managers use the staff role to watch the pipeline, the audit log, and the job queue without deleting accounts or rewriting roles. Admins own users, permissions, feature flags, and the public site content.
        </p>
        <h2>What “AI-ready” means here</h2>
        <p>
          Scoring is a real function: title seniority, company size, and source, weighted and stored on the lead. The first email is a real template filled from that same record. Both run locally. When a lead is created, a LEAD_SCORE job is written to the database queue. The processor can be replaced later with a model call without inventing a new place to put the work.
        </p>
        <p>
          This build does not call a paid API and does not ship your lead list to a hosted model. If you turn the feature flags off, the score badge and the draft button leave the desk. The records stay.
        </p>
      </div>
    </article>
  );
}
