"use client";

import { useState } from "react";
import { ActionForm } from "./action-form";
import { CheckField, Field, TextArea } from "./ui";
import type { ActionState } from "@/lib/types";

export type StepDraft = {
  channel: "email" | "call" | "linkedin";
  delayDays: number;
  subject: string;
  body: string;
};

export function SequenceForm({
  action,
  initial,
  returnTo,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  returnTo?: string;
  initial?: {
    id?: string;
    name: string;
    description: string;
    active: boolean;
    steps: StepDraft[];
  };
}) {
  const [steps, setSteps] = useState<StepDraft[]>(
    initial?.steps.length ? initial.steps : [{ channel: "email", delayDays: 0, subject: "", body: "" }],
  );

  function update(index: number, patch: Partial<StepDraft>) {
    setSteps((current) => current.map((step, stepIndex) => (stepIndex === index ? { ...step, ...patch } : step)));
  }

  return (
    <ActionForm action={action} submitLabel={initial?.id ? "Save sequence" : "Create sequence"} className="grid gap-4">
      {initial?.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
      <input type="hidden" name="stepsJson" value={JSON.stringify(steps)} />
      <Field label="Name" name="name" defaultValue={initial?.name} required maxLength={120} />
      <TextArea label="Description" name="description" defaultValue={initial?.description} rows={3} maxLength={2000} />
      <CheckField label="Sequence is active" name="active" value="true" defaultChecked={initial ? initial.active : true} />
      <div className="grid gap-4">
        {steps.map((step, index) => (
          <fieldset key={index} className="card grid gap-3 p-4">
            <legend className="px-1 text-sm font-semibold">Step {index + 1}</legend>
            <label className="grid gap-1.5 text-sm font-semibold">
              Channel
              <select
                className="field font-normal"
                value={step.channel}
                onChange={(event) => update(index, { channel: event.target.value as StepDraft["channel"] })}
              >
                <option value="email">Email</option>
                <option value="call">Call</option>
                <option value="linkedin">LinkedIn</option>
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-semibold">
              Delay in days
              <input
                className="field font-normal"
                type="number"
                min={0}
                max={90}
                value={step.delayDays}
                onChange={(event) => update(index, { delayDays: Number(event.target.value) })}
              />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold">
              Subject
              <input className="field font-normal" value={step.subject} maxLength={160} onChange={(event) => update(index, { subject: event.target.value })} />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold">
              Copy
              <textarea className="field font-normal" rows={4} value={step.body} maxLength={4000} onChange={(event) => update(index, { body: event.target.value })} />
            </label>
            {steps.length > 1 ? (
              <button
                type="button"
                className="btn btn-secondary btn-small w-fit"
                onClick={() => setSteps((current) => current.filter((_, stepIndex) => stepIndex !== index))}
              >
                Remove step
              </button>
            ) : null}
          </fieldset>
        ))}
      </div>
      {steps.length < 8 ? (
        <button
          type="button"
          className="btn btn-secondary w-fit"
          onClick={() => setSteps((current) => [...current, { channel: "email", delayDays: current.length === 0 ? 0 : 3, subject: "", body: "" }])}
        >
          Add step
        </button>
      ) : null}
    </ActionForm>
  );
}
