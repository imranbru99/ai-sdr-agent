import { notFound } from "next/navigation";
import { addNote, deleteEmail, deleteLead, deleteNote, draftFirstEmail, saveEmail, saveLead, setEmailStatus, updateLeadStatus } from "@/server/actions/leads";
import { bookMeeting } from "@/server/actions/meetings";
import { enrollLead } from "@/server/actions/sequences";
import { COMPANY_SIZES, LEAD_SOURCES, LEAD_STATUSES, MEETING_CHANNELS, labelOf } from "@/lib/constants";
import { computeLeadScore } from "@/lib/scoring";
import { getFlags } from "@/lib/flags";
import { formatWhen, pageWindow, toDatetimeLocal } from "@/lib/format";
import { requireUser } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "../action-form";
import { ConfirmForm } from "../confirm-form";
import { EmptyState, Field, Flash, PageHeader, Pager, ScoreBadge, SelectField, TextArea } from "../ui";

type LeadQuery = { q?: string; status?: string; minScore?: string; page?: string; ok?: string; error?: string };

export async function LeadsList({ base, query }: { base: "/leads" | "/admin/leads"; query: LeadQuery }) {
  const ctx = await requireUser();
  const flags = await getFlags();
  const q = query.q?.trim() ?? "";
  const status = LEAD_STATUSES.includes((query.status ?? "") as (typeof LEAD_STATUSES)[number]) ? query.status : "";
  const minScore = flags.aiScoringEnabled ? Number.parseInt(query.minScore || "", 10) : Number.NaN;
  const { page, size, skip } = pageWindow(query.page);
  const where = {
    ...(status ? { status } : {}),
    ...(Number.isInteger(minScore) ? { score: { gte: minScore } } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q } },
            { email: { contains: q } },
            { title: { contains: q } },
            { company: { name: { contains: q } } },
          ],
        }
      : {}),
  };
  const [total, leads] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.findMany({
      where,
      include: { company: true, owner: true },
      orderBy: flags.aiScoringEnabled ? [{ score: "desc" }, { updatedAt: "desc" }] : [{ updatedAt: "desc" }],
      skip,
      take: size,
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / size));

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Pipeline"
        title="Leads"
        description="Search the book of business, filter the stage, and open a record to research, draft, or book."
        action={
          <div className="flex flex-wrap gap-2">
            {ctx.permissions.has("export.leads") ? (
              <a className="btn btn-secondary" href="/api/export/leads">
                Export CSV
              </a>
            ) : null}
            <a className="btn btn-primary" href={base === "/admin/leads" ? "/admin/leads/new" : "/leads/new"}>
              New lead
            </a>
          </div>
        }
      />
      <Flash ok={query.ok} error={query.error} />
      <form className="grid gap-3 md:grid-cols-4" method="get">
        <label className="grid gap-1 text-sm font-semibold md:col-span-2">
          Search
          <input className="field" name="q" defaultValue={q} placeholder="Name, title, email, company" />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Status
          <select className="field" name="status" defaultValue={status}>
            <option value="">Any status</option>
            {LEAD_STATUSES.map((item) => (
              <option key={item} value={item}>
                {labelOf(item)}
              </option>
            ))}
          </select>
        </label>
        {flags.aiScoringEnabled ? (
          <label className="grid gap-1 text-sm font-semibold">
            Minimum score
            <input className="field" name="minScore" type="number" min={0} max={100} defaultValue={query.minScore ?? ""} />
          </label>
        ) : (
          <p className="self-end text-sm text-muted">Score filter is hidden while scoring is off.</p>
        )}
        <div className="flex gap-2 md:col-span-4">
          <button className="btn btn-secondary" type="submit">
            Apply filters
          </button>
          <a className="btn btn-secondary" href={base}>
            Reset
          </a>
        </div>
      </form>
      {leads.length === 0 ? (
        <EmptyState title="No leads match" body="Clear the filters or add a person once their company is on the desk." href="/leads/new" label="New lead" />
      ) : (
        <div className="card overflow-x-auto" tabIndex={0}>
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <thead>
              <tr>
                {["Lead", "Company", "Status", ...(flags.aiScoringEnabled ? ["Score"] : []), "Source", "Owner", ""].map((column) => (
                  <th key={column || "open"} className="th">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead.id}>
                  <td className="td">
                    <a className="font-semibold underline-offset-2 hover:underline" href={`/leads/${lead.id}`}>
                      {lead.name}
                    </a>
                    <p className="text-muted">{lead.title}</p>
                  </td>
                  <td className="td">{lead.company.name}</td>
                  <td className="td">{labelOf(lead.status)}</td>
                  {flags.aiScoringEnabled ? (
                    <td className="td">
                      <ScoreBadge score={lead.score} />
                    </td>
                  ) : null}
                  <td className="td">{labelOf(lead.source)}</td>
                  <td className="td">{lead.owner?.name ?? "Unassigned"}</td>
                  <td className="td">
                    <a className="btn btn-secondary btn-small" href={`/leads/${lead.id}`}>
                      Open
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pages={pages} path={base} query={{ q, status, minScore: query.minScore }} />
      <p className="text-xs text-muted">Company sizes used by scoring: {COMPANY_SIZES.join(", ")}.</p>
    </div>
  );
}

export async function LeadCreate({ returnTo }: { returnTo?: "admin" }) {
  await requireUser();
  const [companies, users, ctx] = await Promise.all([
    prisma.company.findMany({ orderBy: { name: "asc" } }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
    requireUser(),
  ]);
  if (companies.length === 0) {
    return <EmptyState title="Add a company first" body="A lead has to belong to an account." href="/companies/new" label="New company" />;
  }
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Pipeline" title="New lead" description="The score is calculated from title, company size, and source as soon as you save, and a scoring job is queued." />
      <div className="card p-5">
        <LeadFields actionLabel="Create lead" companies={companies} users={ctx.permissions.has("users.write") ? users : []} returnTo={returnTo} />
      </div>
    </div>
  );
}

function LeadFields({
  companies,
  users,
  lead,
  actionLabel,
  returnTo,
}: {
  companies: { id: string; name: string }[];
  users: { id: string; name: string }[];
  lead?: {
    id: string;
    name: string;
    title: string;
    email: string;
    phone: string;
    companyId: string;
    status: string;
    source: string;
    painPoint: string;
    ownerId: string | null;
  };
  actionLabel: string;
  returnTo?: "admin";
}) {
  return (
    <ActionForm action={saveLead} submitLabel={actionLabel}>
      {lead ? <input type="hidden" name="id" value={lead.id} /> : null}
      {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Name" name="name" defaultValue={lead?.name} required maxLength={120} autoComplete="name" />
        <Field label="Title" name="title" defaultValue={lead?.title} required maxLength={120} hint="Title seniority is 45% of the score." />
        <Field label="Email" name="email" type="email" defaultValue={lead?.email} required autoComplete="email" />
        <Field label="Phone" name="phone" defaultValue={lead?.phone} autoComplete="tel" maxLength={40} />
        <SelectField label="Company" name="companyId" defaultValue={lead?.companyId} required>
          <option value="">Select a company</option>
          {companies.map((company) => (
            <option key={company.id} value={company.id}>
              {company.name}
            </option>
          ))}
        </SelectField>
        <SelectField label="Status" name="status" defaultValue={lead?.status ?? "new"} required>
          {LEAD_STATUSES.map((status) => (
            <option key={status} value={status}>
              {labelOf(status)}
            </option>
          ))}
        </SelectField>
        <SelectField label="Source" name="source" defaultValue={lead?.source ?? "outbound"} required hint="Source is 20% of the score.">
          {LEAD_SOURCES.map((source) => (
            <option key={source} value={source}>
              {labelOf(source)}
            </option>
          ))}
        </SelectField>
        {users.length > 0 ? (
          <SelectField label="Owner" name="ownerId" defaultValue={lead?.ownerId ?? ""}>
            <option value="">Assign to me</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </SelectField>
        ) : null}
      </div>
      <TextArea
        label="Pain point"
        name="painPoint"
        defaultValue={lead?.painPoint}
        maxLength={500}
        hint="This sentence is written into the first-touch draft."
      />
    </ActionForm>
  );
}

export async function LeadWorkspace({ id }: { id: string }) {
  const ctx = await requireUser();
  const flags = await getFlags();
  const lead = await prisma.lead.findUnique({
    where: { id },
    include: {
      company: true,
      owner: true,
      notes: { include: { author: true }, orderBy: { createdAt: "desc" } },
      emails: { orderBy: { createdAt: "desc" } },
      meetings: { orderBy: { start: "asc" } },
      enrollments: { include: { sequence: true } },
    },
  });
  if (!lead) notFound();
  const [companies, users, sequences, pendingJobs] = await Promise.all([
    prisma.company.findMany({ orderBy: { name: "asc" } }),
    ctx.permissions.has("users.write") ? prisma.user.findMany({ orderBy: { name: "asc" } }) : Promise.resolve([]),
    prisma.sequence.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.job.count({ where: { type: "LEAD_SCORE", status: "pending", payload: { contains: `"${lead.id}"` } } }),
  ]);
  const breakdown = computeLeadScore({ title: lead.title, companySize: lead.company.size, source: lead.source });
  const startDefault = new Date();
  startDefault.setDate(startDefault.getDate() + 1);
  startDefault.setHours(10, 0, 0, 0);
  const endDefault = new Date(startDefault.getTime() + 30 * 60 * 1000);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={lead.company.name}
        title={lead.name}
        description={`${lead.title} · ${lead.email}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {flags.aiScoringEnabled ? <ScoreBadge score={lead.score} /> : null}
            <a className="btn btn-secondary" href={`/companies/${lead.companyId}`}>
              Open company
            </a>
          </div>
        }
      />
      {flags.aiScoringEnabled ? (
        <p className="text-sm text-muted">
          Stored score {lead.score}. Seniority {breakdown.seniority}, company size {breakdown.size}, source {breakdown.source}. Weights are 45%, 35%, and 20%.
          {pendingJobs > 0 ? " A scoring job is queued and will refresh the score and notify the team if it is 80 or higher." : ""}
        </p>
      ) : (
        <p className="text-sm text-muted">Lead scores are hidden. An admin can turn them back on in workspace settings.</p>
      )}
      <section className="card grid gap-4 p-5">
        <h2 className="font-serif text-2xl">Stage</h2>
        <form action={updateLeadStatus} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="id" value={lead.id} />
          <SelectField label="Status" name="status" defaultValue={lead.status}>
            {LEAD_STATUSES.map((status) => (
              <option key={status} value={status}>
                {labelOf(status)}
              </option>
            ))}
          </SelectField>
          <button className="btn btn-secondary" type="submit">
            Update status
          </button>
        </form>
      </section>
      <section className="card p-5">
        <h2 className="mb-4 font-serif text-2xl">Record</h2>
        <LeadFields actionLabel="Save lead" companies={companies} users={users} lead={lead} />
      </section>
      <section className="card grid gap-4 p-5">
        <h2 className="font-serif text-2xl">Research notes</h2>
        {lead.notes.length === 0 ? <p className="text-sm text-muted">No notes yet. Capture what the rep learned before the first email.</p> : null}
        <ul className="grid gap-3">
          {lead.notes.map((note) => (
            <li key={note.id} className="rounded-xl border border-line p-3">
              <p className="whitespace-pre-wrap">{note.body}</p>
              <p className="mt-2 text-xs text-muted">
                {note.author?.name ?? "Former teammate"} · {formatWhen(note.createdAt)}
              </p>
              {note.authorId === ctx.user.id || ctx.permissions.has("admin.access") ? (
                <div className="mt-2">
                  <ConfirmForm action={deleteNote} message="Delete this research note?" label="Delete note" hidden={{ id: note.id }} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
        <ActionForm action={addNote} submitLabel="Add note">
          <input type="hidden" name="leadId" value={lead.id} />
          <TextArea label="Note" name="body" required maxLength={4000} rows={4} />
        </ActionForm>
      </section>
      <section id="outreach" className="card grid gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl">Outreach</h2>
          {flags.aiDraftsEnabled ? (
            <form action={draftFirstEmail}>
              <input type="hidden" name="leadId" value={lead.id} />
              <button className="btn btn-primary" type="submit">
                Draft first email
              </button>
            </form>
          ) : (
            <p className="text-sm text-muted">First-touch drafts are turned off.</p>
          )}
        </div>
        <p className="text-sm text-muted">
          Drafts stay on this desk. Marking an email sent moves a new or researching lead to contacted. Marking it replied moves the lead to replied unless they are already qualified or disqualified.
        </p>
        {lead.emails.length === 0 ? <p className="text-sm text-muted">No emails yet.</p> : null}
        {lead.emails.map((email) => (
          <article key={email.id} className="grid gap-3 rounded-xl border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">{email.subject}</h3>
              <span className="text-sm text-muted">{labelOf(email.status)}</span>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-sm">{email.body}</pre>
            {email.status === "draft" ? (
              <ActionForm action={saveEmail} submitLabel="Save draft">
                <input type="hidden" name="id" value={email.id} />
                <input type="hidden" name="leadId" value={lead.id} />
                <input type="hidden" name="status" value="draft" />
                <Field label="Subject" name="subject" defaultValue={email.subject} required maxLength={180} />
                <TextArea label="Body" name="body" defaultValue={email.body} required rows={8} maxLength={8000} />
              </ActionForm>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {email.status === "draft" ? (
                <form action={setEmailStatus}>
                  <input type="hidden" name="id" value={email.id} />
                  <input type="hidden" name="status" value="sent" />
                  <button className="btn btn-secondary btn-small" type="submit">
                    Mark as sent
                  </button>
                </form>
              ) : null}
              {email.status === "sent" ? (
                <form action={setEmailStatus}>
                  <input type="hidden" name="id" value={email.id} />
                  <input type="hidden" name="status" value="replied" />
                  <button className="btn btn-secondary btn-small" type="submit">
                    Mark as replied
                  </button>
                </form>
              ) : null}
              <ConfirmForm action={deleteEmail} message="Delete this email?" label="Delete email" hidden={{ id: email.id }} />
            </div>
          </article>
        ))}
      </section>
      <section id="meetings" className="card grid gap-4 p-5">
        <h2 className="font-serif text-2xl">Meetings</h2>
        {lead.meetings.length === 0 ? <p className="text-sm text-muted">Nothing booked yet.</p> : null}
        <ul className="grid gap-2 text-sm">
          {lead.meetings.map((meeting) => (
            <li key={meeting.id}>
              {formatWhen(meeting.start)} · {labelOf(meeting.channel)} · {labelOf(meeting.status)}
              {meeting.notes ? ` · ${meeting.notes}` : ""}
            </li>
          ))}
        </ul>
        <ActionForm action={bookMeeting} submitLabel="Book meeting">
          <input type="hidden" name="leadId" value={lead.id} />
          <input type="hidden" name="returnTo" value="lead" />
          <input type="hidden" name="status" value="booked" />
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Start" name="start" type="datetime-local" required defaultValue={toDatetimeLocal(startDefault)} />
            <Field label="End" name="end" type="datetime-local" required defaultValue={toDatetimeLocal(endDefault)} />
            <SelectField label="Channel" name="channel" defaultValue="zoom">
              {MEETING_CHANNELS.map((channel) => (
                <option key={channel} value={channel}>
                  {labelOf(channel)}
                </option>
              ))}
            </SelectField>
          </div>
          <TextArea label="Notes" name="notes" rows={3} maxLength={2000} />
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="qualify" defaultChecked className="mt-1" />
            <span>Mark the lead qualified when this meeting is booked.</span>
          </label>
        </ActionForm>
      </section>
      <section className="card grid gap-4 p-5">
        <h2 className="font-serif text-2xl">Sequences</h2>
        {lead.enrollments.length === 0 ? <p className="text-sm text-muted">This lead is not in a sequence.</p> : null}
        <ul className="grid gap-2 text-sm">
          {lead.enrollments.map((enrollment) => (
            <li key={enrollment.id}>
              <a className="font-semibold underline-offset-2 hover:underline" href={`/sequences/${enrollment.sequenceId}`}>
                {enrollment.sequence.name}
              </a>{" "}
              · {labelOf(enrollment.status)} · step {enrollment.currentStep}
            </li>
          ))}
        </ul>
        {sequences.length > 0 ? (
          <form action={enrollLead} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="leadId" value={lead.id} />
            <SelectField label="Enroll in" name="sequenceId" required>
              {sequences.map((sequence) => (
                <option key={sequence.id} value={sequence.id}>
                  {sequence.name}
                </option>
              ))}
            </SelectField>
            <button className="btn btn-secondary" type="submit">
              Enroll
            </button>
          </form>
        ) : (
          <a className="btn btn-secondary w-fit" href="/sequences/new">
            Create a sequence
          </a>
        )}
      </section>
      {ctx.permissions.has("leads.delete") ? (
        <ConfirmForm action={deleteLead} message={`Delete ${lead.name} and the notes, emails, and meetings on this record?`} label="Delete lead" hidden={{ id: lead.id }} />
      ) : null}
    </div>
  );
}
