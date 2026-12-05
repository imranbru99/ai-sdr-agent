import type { Metadata } from "next";
import { sendContact } from "@/server/actions/contact";
import { getFlags } from "@/lib/flags";
import { ActionForm } from "@/components/action-form";
import { Field, Flash, TextArea } from "@/components/ui";

export const metadata: Metadata = {
  title: "Contact",
  description: "Ask about a plan or a rollout. Messages are stored on this server.",
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ plan?: string; ok?: string }> }) {
  const query = await searchParams;
  const flags = await getFlags();
  const plan = query.plan?.slice(0, 80) ?? "";
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 lg:grid-cols-[1fr_1fr]">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">Contact</p>
        <h1 className="mt-2 font-serif text-4xl">Tell us which desk you want to stand up.</h1>
        <p className="mt-4 text-muted">
          The form writes a message into this app’s database. Email {flags.supportEmail} if you already know the team. There is no payment step.
        </p>
        {plan ? <p className="mt-4 text-sm">You are asking about the {plan} plan.</p> : null}
      </div>
      <div className="card p-5">
        <Flash ok={query.ok} />
        {query.ok === "sent" ? null : (
          <ActionForm action={sendContact} submitLabel="Send message">
            <input type="hidden" name="plan" value={plan} />
            <Field label="Name" name="name" required autoComplete="name" maxLength={80} />
            <Field label="Work email" name="email" type="email" required autoComplete="email" />
            <Field label="Company" name="company" autoComplete="organization" maxLength={120} />
            <TextArea label="Message" name="message" required minLength={10} maxLength={4000} rows={6} hint="Include team size and whether you want scoring on from day one." />
          </ActionForm>
        )}
      </div>
    </div>
  );
}
