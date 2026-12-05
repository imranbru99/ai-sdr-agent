import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy", description: "How AI SDR Agent stores accounts, leads, and the session cookie." };

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-serif text-4xl">Privacy</h1>
      <div className="prose-sdr">
        <p>This build stores data in a SQLite file on the machine running the app. It does not send leads to a hosted model or a payment processor.</p>
        <h2>Accounts</h2>
        <p>We store your name, email, password hash, title, phone, timezone, and notification preference. Passwords are hashed with bcrypt. We do not keep the original password.</p>
        <h2>Workspace data</h2>
        <p>Companies, leads, notes, emails, meetings, sequences, and files you describe in media metadata stay in the same database. CSV export downloads that lead data to your browser.</p>
        <h2>Contact form</h2>
        <p>Messages sent from the contact page, including an optional plan name, are stored so an admin can read them in the inbox.</p>
        <h2>Cookies</h2>
        <p>The session cookie is named sdr_session. It is httpOnly, used only to keep you signed in, and expires after seven days. A separate browser setting remembers light or dark mode and is not sent to the server.</p>
        <h2>Feature flags</h2>
        <p>Admins can hide lead scores and first-touch drafts. Hiding them does not delete the stored score or existing drafts.</p>
        <h2>Removal</h2>
        <p>Admins can delete users and records from the console. To erase the whole workspace, stop the server and delete the SQLite file named in DATABASE_URL.</p>
      </div>
    </article>
  );
}
