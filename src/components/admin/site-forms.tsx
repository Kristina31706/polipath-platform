"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/validation";
import { FieldError } from "@/components/ui";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

function Status({ state }: { state: FormState }) {
  if (!state?.message) return null;
  return <span className={`text-sm ${state.errors ? "text-brick" : "text-ok"}`} aria-live="polite">{state.message}</span>;
}

export function SiteDetailsForm({ action, values }: { action: Action; values: { operatorName: string; operatorAddress: string; contactEmail: string } }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-3">
      <div>
        <label htmlFor="operatorName" className="label">Who runs the site</label>
        <input id="operatorName" name="operatorName" defaultValue={values.operatorName} className="input" placeholder="Your full name or your company's legal name" />
        <FieldError errors={state?.errors?.operatorName} />
      </div>
      <div>
        <label htmlFor="operatorAddress" className="label">Address</label>
        <input id="operatorAddress" name="operatorAddress" defaultValue={values.operatorAddress} className="input" placeholder="Street, city, country (and VAT number if you have one)" />
        <FieldError errors={state?.errors?.operatorAddress} />
      </div>
      <div>
        <label htmlFor="contactEmail" className="label">Contact email</label>
        <input id="contactEmail" name="contactEmail" type="email" defaultValue={values.contactEmail} className="input" placeholder="hello@your-domain.com" />
        <p className="mt-1 text-sm text-ink-2">Shown on the contact and legal pages. New contact messages and teaching applications are also sent here.</p>
        <FieldError errors={state?.errors?.contactEmail} />
      </div>
      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-primary">Save</button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function LegalTextForm({ action, text, builtIn }: { action: Action; text: string; builtIn: string }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-3">
      <textarea name="text" defaultValue={text || builtIn.trim()} rows={16} className="input font-mono text-sm" aria-label="Page text" />
      <p className="text-sm text-ink-2">
        Uses the same simple formatting as lessons (## for a heading, - for a list). {text ? "You are using your own text." : "This is the built-in text; change anything and save to make it yours."} Save it empty to go back to the built-in text.
      </p>
      <FieldError errors={state?.errors?.text} />
      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-primary">Save</button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function TestEmailForm({ action }: { action: (state: FormState) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-3">
      <button disabled={pending} className="btn-ghost">{pending ? "Sending…" : "Send me a test email"}</button>
      {state?.message && <span className="text-sm text-ink-2" aria-live="polite">{state.message}</span>}
    </form>
  );
}
