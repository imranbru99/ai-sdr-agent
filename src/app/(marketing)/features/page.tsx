import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Features",
  description: "Pipeline, companies, sequences, local scoring, first-touch drafts, meetings, roles, and a job queue.",
};

const features = [
  ["Pipeline", "Filter leads by status and score, then open a record that holds notes, emails, meetings, and sequence enrollment."],
  ["Companies", "Keep domain, industry, size, and country on the account. Size is one of the three inputs to the lead score."],
  ["Local score", "A deterministic score from 0 to 100 uses title seniority, company size, and source. It is stored on the lead and recalculated by the job queue."],
  ["First-touch draft", "One button writes a subject and body from the company, title, and pain point, and saves it as a draft you can edit."],
  ["Sequences", "Build email, call, and LinkedIn steps with a delay, then enroll a lead and track which step they are on."],
  ["Meetings", "Book a slot on a lead, mark it held, no-show, or cancelled, and see the week on the dashboard."],
  ["Roles", "Admin, staff, and rep permissions live in the database. Staff can run the console without editing roles or deleting users."],
  ["Job queue", "The Job table is the queue. Run it from the admin button or with npm run jobs. High scores of 80 and above write a notification."],
  ["Export", "Download the lead book as CSV, including company, score, source, and pain point."],
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">Features</p>
      <h1 className="mt-2 max-w-3xl font-serif text-4xl md:text-5xl">Everything a rep touches between the account list and the calendar invite.</h1>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {features.map(([title, body]) => (
          <article key={title} id={title.toLowerCase().replace(/\s+/g, "-")} className="card p-5">
            <h2 className="font-serif text-2xl">{title}</h2>
            <p className="mt-2 text-muted">{body}</p>
          </article>
        ))}
      </div>
      <p className="mt-8">
        <a className="btn btn-primary" href="/pricing">
          See pricing
        </a>
      </p>
    </div>
  );
}
