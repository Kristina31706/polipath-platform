"use client";

import { useActionState } from "react";
import { applyToTeach, sendContactMessage } from "@/app/actions/site";
import { resendVerification } from "@/app/actions/auth";
import { FieldError } from "@/components/ui";

function Done({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="status" className="rounded-xl bg-ok/10 px-5 py-4">
      <p className="font-serif text-xl font-bold">{title}</p>
      <p className="mt-1 text-ink-2">{children}</p>
    </div>
  );
}

export function ContactForm({ name, email }: { name?: string; email?: string }) {
  const [state, action, pending] = useActionState(sendContactMessage, undefined);
  if (state?.message === "sent") return <Done title="Message sent">Thank you. We will answer by email as soon as we can.</Done>;
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="label">Your name</label>
          <input id="name" name="name" defaultValue={state?.values?.name ?? name} autoComplete="name" required className="input" />
          <FieldError errors={state?.errors?.name} />
        </div>
        <div>
          <label htmlFor="email" className="label">Your email</label>
          <input id="email" name="email" type="email" defaultValue={state?.values?.email ?? email} autoComplete="email" required className="input" />
          <FieldError errors={state?.errors?.email} />
        </div>
      </div>
      <div>
        <label htmlFor="subject" className="label">Subject</label>
        <input id="subject" name="subject" defaultValue={state?.values?.subject} required maxLength={150} className="input" />
        <FieldError errors={state?.errors?.subject} />
      </div>
      <div>
        <label htmlFor="body" className="label">Message</label>
        <textarea id="body" name="body" defaultValue={state?.values?.body} required rows={7} maxLength={5000} className="input" />
        <FieldError errors={state?.errors?.body} />
      </div>
      {/* Not for people: left empty by real visitors. */}
      <div aria-hidden className="hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <FieldError errors={state?.errors?.form} />
      <button disabled={pending} className="btn-primary">{pending ? "Sending…" : "Send message"}</button>
    </form>
  );
}

export function ApplicationForm() {
  const [state, action, pending] = useActionState(applyToTeach, undefined);
  if (state?.message === "sent") return <Done title="Application sent">Thank you. We read every application and will answer by email.</Done>;
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="subjects" className="label">Which courses or subjects could you teach?</label>
        <input id="subjects" name="subjects" defaultValue={state?.values?.subjects} required maxLength={300} className="input" placeholder="For example: Mathematical Analysis I, Physics I" />
        <FieldError errors={state?.errors?.subjects} />
      </div>
      <div>
        <label htmlFor="background" className="label">Your studies and experience</label>
        <textarea id="background" name="background" defaultValue={state?.values?.background} required rows={5} maxLength={3000} className="input" />
        <p className="mt-1 text-xs text-ink-2">Your programme and year, the grades you got in these courses, any tutoring you have done.</p>
        <FieldError errors={state?.errors?.background} />
      </div>
      <div>
        <label htmlFor="motivation" className="label">Why do you want to teach on PoliPath?</label>
        <textarea id="motivation" name="motivation" defaultValue={state?.values?.motivation} required rows={5} maxLength={3000} className="input" />
        <FieldError errors={state?.errors?.motivation} />
      </div>
      <FieldError errors={state?.errors?.form} />
      <button disabled={pending} className="btn-primary">{pending ? "Sending…" : "Send application"}</button>
    </form>
  );
}

export function VerifyEmailNotice({ email }: { email: string }) {
  const [state, action, pending] = useActionState(resendVerification, undefined);
  return (
    <form action={action} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-brick/50 bg-brick/5 px-4 py-3 text-sm">
      <p aria-live="polite">
        {state?.message ?? (
          <>Please confirm your email. We sent a link to <strong>{email}</strong>.</>
        )}
      </p>
      {!state?.message && <button disabled={pending} className="btn-ghost">{pending ? "Sending…" : "Send it again"}</button>}
    </form>
  );
}
