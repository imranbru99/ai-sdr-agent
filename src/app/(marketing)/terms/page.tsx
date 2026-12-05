import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms", description: "Terms for using the AI SDR Agent workspace." };

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-serif text-4xl">Terms</h1>
      <div className="prose-sdr">
        <p>The application code is offered under the MIT license. These terms describe how to use the workspace you run.</p>
        <h2>Your data</h2>
        <p>You are responsible for the lead and company data you enter, and for having a lawful basis to contact those people. Do not load data you are not allowed to store.</p>
        <h2>Outreach</h2>
        <p>Drafts are saved locally. This build does not send email. If you later connect a sender, you are responsible for consent, identification, and unsubscribe handling.</p>
        <h2>Accounts</h2>
        <p>Keep your password private. Admins can reset a password from the user record. Staff cannot delete users or edit roles.</p>
        <h2>Pricing page</h2>
        <p>Plan prices are invitations to talk. Submitting the contact form does not create a subscription and does not charge a card.</p>
        <h2>Availability</h2>
        <p>This self-hosted build has no uptime commitment. The job queue runs when you start the processor or press the admin button.</p>
        <h2>No warranty</h2>
        <p>The software is provided as is, without warranty of any kind. You assume the risk of running it against your own pipeline data.</p>
      </div>
    </article>
  );
}
