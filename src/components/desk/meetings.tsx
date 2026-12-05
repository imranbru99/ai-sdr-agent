import { bookMeeting, deleteMeeting, updateMeeting } from "@/server/actions/meetings";
import { MEETING_CHANNELS, MEETING_STATUSES, labelOf } from "@/lib/constants";
import { formatWhen, toDatetimeLocal } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "../action-form";
import { ConfirmForm } from "../confirm-form";
import { EmptyState, Field, Flash, PageHeader, SelectField, TextArea } from "../ui";

export async function MeetingsDesk({
  query,
  returnTo,
}: {
  query: { ok?: string; error?: string };
  returnTo?: "admin";
}) {
  await requirePermission("meetings.read");
  const [meetings, leads] = await Promise.all([
    prisma.meeting.findMany({ include: { lead: true, bookedBy: true }, orderBy: { start: "asc" } }),
    prisma.lead.findMany({ orderBy: { name: "asc" } }),
  ]);
  const startDefault = new Date();
  startDefault.setDate(startDefault.getDate() + 1);
  startDefault.setHours(10, 0, 0, 0);
  const endDefault = new Date(startDefault.getTime() + 30 * 60 * 1000);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Calendar"
        title="Meetings"
        description="Book time on a lead. Cancelled meetings stay on the record and drop out of the weekly count."
      />
      <Flash ok={query.ok} error={query.error} />
      {leads.length === 0 ? (
        <EmptyState title="Add a lead before booking" body="Meetings belong to a person, not a blank slot." href="/leads/new" label="New lead" />
      ) : (
        <section className="card p-5">
          <h2 className="mb-4 font-serif text-2xl">Book a meeting</h2>
          <ActionForm action={bookMeeting} submitLabel="Book meeting">
            {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
            <div className="grid gap-4 md:grid-cols-2">
              <SelectField label="Lead" name="leadId" required>
                {leads.map((lead) => (
                  <option key={lead.id} value={lead.id}>
                    {lead.name} · {lead.title}
                  </option>
                ))}
              </SelectField>
              <SelectField label="Channel" name="channel" defaultValue="zoom">
                {MEETING_CHANNELS.map((channel) => (
                  <option key={channel} value={channel}>
                    {labelOf(channel)}
                  </option>
                ))}
              </SelectField>
              <Field label="Start" name="start" type="datetime-local" required defaultValue={toDatetimeLocal(startDefault)} />
              <Field label="End" name="end" type="datetime-local" required defaultValue={toDatetimeLocal(endDefault)} />
              <SelectField label="Status" name="status" defaultValue="booked">
                {MEETING_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {labelOf(status)}
                  </option>
                ))}
              </SelectField>
            </div>
            <TextArea label="Notes" name="notes" rows={3} maxLength={2000} />
            <label className="flex items-start gap-2 text-sm">
              <input className="mt-1" type="checkbox" name="qualify" />
              <span>Mark the lead qualified.</span>
            </label>
          </ActionForm>
        </section>
      )}
      {meetings.length === 0 ? <p className="text-sm text-muted">No meetings on the desk.</p> : null}
      <div className="grid gap-4">
        {meetings.map((meeting) => (
          <details key={meeting.id} className="card p-4">
            <summary className="font-semibold">
              {meeting.lead.name} · {formatWhen(meeting.start)} · {labelOf(meeting.status)}
            </summary>
            <form action={updateMeeting} className="mt-4 grid gap-3">
              <input type="hidden" name="id" value={meeting.id} />
              {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
              <SelectField label="Lead" name="leadId" defaultValue={meeting.leadId}>
                {leads.map((lead) => (
                  <option key={lead.id} value={lead.id}>
                    {lead.name}
                  </option>
                ))}
              </SelectField>
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Start" name="start" type="datetime-local" required defaultValue={toDatetimeLocal(meeting.start)} />
                <Field label="End" name="end" type="datetime-local" required defaultValue={toDatetimeLocal(meeting.end)} />
                <SelectField label="Channel" name="channel" defaultValue={meeting.channel}>
                  {MEETING_CHANNELS.map((channel) => (
                    <option key={channel} value={channel}>
                      {labelOf(channel)}
                    </option>
                  ))}
                </SelectField>
                <SelectField label="Status" name="status" defaultValue={meeting.status}>
                  {MEETING_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {labelOf(status)}
                    </option>
                  ))}
                </SelectField>
              </div>
              <TextArea label="Notes" name="notes" defaultValue={meeting.notes} rows={3} maxLength={2000} />
              <p className="text-xs text-muted">Booked by {meeting.bookedBy?.name ?? "a former teammate"}.</p>
              <button className="btn btn-secondary w-fit" type="submit">
                Save meeting
              </button>
            </form>
            <div className="mt-3">
              <ConfirmForm
                action={deleteMeeting}
                message="Delete this meeting?"
                label="Delete meeting"
                hidden={{ id: meeting.id, returnTo: returnTo ?? "" }}
              />
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
