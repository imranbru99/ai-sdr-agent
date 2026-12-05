import { notFound } from "next/navigation";
import { deleteSequence, enrollLead, saveSequence, unenrollLead, updateEnrollment } from "@/server/actions/sequences";
import { ENROLLMENT_STATUSES, labelOf } from "@/lib/constants";
import { requireUser } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { ConfirmForm } from "../confirm-form";
import { SequenceForm } from "../sequence-form";
import { EmptyState, Flash, PageHeader, SelectField } from "../ui";

export async function SequencesList({
  base,
  query,
}: {
  base: "/sequences" | "/admin/sequences";
  query: { ok?: string; error?: string };
}) {
  await requireUser();
  const sequences = await prisma.sequence.findMany({
    include: { _count: { select: { steps: true, enrollments: true } }, owner: true },
    orderBy: { updatedAt: "desc" },
  });
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Outreach"
        title="Sequences"
        description="A sequence is a short list of emails, calls, and LinkedIn touches with a delay on each step."
        action={
          <a className="btn btn-primary" href={`${base}/new`}>
            New sequence
          </a>
        }
      />
      <Flash ok={query.ok} error={query.error} />
      {sequences.length === 0 ? (
        <EmptyState title="No sequences yet" body="Write the first three touches before you enroll anyone." href={`${base}/new`} label="New sequence" />
      ) : (
        <div className="card overflow-x-auto" tabIndex={0}>
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr>
                {["Sequence", "Steps", "Enrolled", "Status", "Owner"].map((column) => (
                  <th key={column} className="th">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sequences.map((sequence) => (
                <tr key={sequence.id}>
                  <td className="td">
                    <a className="font-semibold underline-offset-2 hover:underline" href={`${base}/${sequence.id}`}>
                      {sequence.name}
                    </a>
                    {sequence.description ? <p className="text-muted">{sequence.description}</p> : null}
                  </td>
                  <td className="td">{sequence._count.steps}</td>
                  <td className="td">{sequence._count.enrollments}</td>
                  <td className="td">{sequence.active ? "Active" : "Paused"}</td>
                  <td className="td">{sequence.owner?.name ?? "Unassigned"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export async function SequenceEditor({ id, returnTo }: { id?: string; returnTo?: "admin" }) {
  const ctx = await requireUser();
  const sequence = id
    ? await prisma.sequence.findUnique({
        where: { id },
        include: {
          steps: { orderBy: { order: "asc" } },
          enrollments: { include: { lead: true }, orderBy: { enrolledAt: "desc" } },
        },
      })
    : null;
  if (id && !sequence) notFound();
  const leads = sequence
    ? await prisma.lead.findMany({
        where: { id: { notIn: sequence.enrollments.map((enrollment) => enrollment.leadId) } },
        orderBy: { name: "asc" },
      })
    : [];
  const base = returnTo === "admin" ? "/admin/sequences" : "/sequences";

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Outreach"
        title={sequence ? sequence.name : "New sequence"}
        description="Email steps need a subject. Call and LinkedIn steps only need the copy the rep will use."
        action={
          <a className="btn btn-secondary" href={base}>
            All sequences
          </a>
        }
      />
      <div className="card p-5">
        <SequenceForm
          action={saveSequence}
          returnTo={returnTo}
          initial={
            sequence
              ? {
                  id: sequence.id,
                  name: sequence.name,
                  description: sequence.description,
                  active: sequence.active,
                  steps: sequence.steps.map((step) => ({
                    channel: step.channel as "email" | "call" | "linkedin",
                    delayDays: step.delayDays,
                    subject: step.subject,
                    body: step.body,
                  })),
                }
              : undefined
          }
        />
      </div>
      {sequence ? (
        <section className="card grid gap-4 p-5">
          <h2 className="font-serif text-2xl">Enrollment</h2>
          {leads.length === 0 ? (
            <p className="text-sm text-muted">Every lead is already enrolled, or there are no leads yet.</p>
          ) : (
            <form action={enrollLead} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="sequenceId" value={sequence.id} />
              {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
              <SelectField label="Lead" name="leadId" required>
                {leads.map((lead) => (
                  <option key={lead.id} value={lead.id}>
                    {lead.name} · {lead.title}
                  </option>
                ))}
              </SelectField>
              <button className="btn btn-primary" type="submit">
                Enroll lead
              </button>
            </form>
          )}
          {sequence.enrollments.length === 0 ? <p className="text-sm text-muted">Nobody is enrolled.</p> : null}
          <ul className="grid gap-3">
            {sequence.enrollments.map((enrollment) => (
              <li key={enrollment.id} className="rounded-xl border border-line p-3">
                <a className="font-semibold underline-offset-2 hover:underline" href={`/leads/${enrollment.leadId}`}>
                  {enrollment.lead.name}
                </a>
                <form action={updateEnrollment} className="mt-3 flex flex-wrap items-end gap-3">
                  <input type="hidden" name="id" value={enrollment.id} />
                  <SelectField label="Status" name="status" defaultValue={enrollment.status}>
                    {ENROLLMENT_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {labelOf(status)}
                      </option>
                    ))}
                  </SelectField>
                  <label className="grid gap-1 text-sm font-semibold">
                    Current step
                    <input className="field" type="number" name="currentStep" min={0} max={sequence.steps.length} defaultValue={enrollment.currentStep} />
                  </label>
                  <button className="btn btn-secondary" type="submit">
                    Update enrollment
                  </button>
                </form>
                <div className="mt-3">
                  <ConfirmForm action={unenrollLead} message={`Remove ${enrollment.lead.name} from this sequence?`} label="Remove" hidden={{ id: enrollment.id }} />
                </div>
              </li>
            ))}
          </ul>
          <ol className="grid gap-2 text-sm">
            {sequence.steps.map((step) => (
              <li key={step.id}>
                Day {step.delayDays} · {labelOf(step.channel)}
                {step.subject ? ` · ${step.subject}` : ""}
              </li>
            ))}
          </ol>
          {ctx.permissions.has("sequences.delete") ? (
            <ConfirmForm
              action={deleteSequence}
              message="Delete this sequence and its enrollments?"
              label="Delete sequence"
              hidden={{ id: sequence.id, returnTo: returnTo ?? "" }}
            />
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
