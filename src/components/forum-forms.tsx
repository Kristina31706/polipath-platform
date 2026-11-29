"use client";

import { useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/lib/validation";
import { FieldError } from "@/components/ui";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

export function NewThreadForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="title" className="label">Title</label>
        <input id="title" name="title" required maxLength={160} className="input" placeholder="Ask a clear, specific question" />
        <FieldError errors={state?.errors?.title} />
      </div>
      <div>
        <label htmlFor="body" className="label">Message</label>
        <textarea id="body" name="body" required rows={8} className="input" placeholder="Give details: what you tried, where you are stuck." />
        <p className="mt-1 text-xs text-ink-2">You can use Markdown for **bold**, lists and links.</p>
        <FieldError errors={state?.errors?.body} />
      </div>
      {state?.message && <p className="text-sm text-brick">{state.message}</p>}
      <button disabled={pending} className="btn-primary">{pending ? "Posting…" : "Post thread"}</button>
    </form>
  );
}

export function ReplyForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.message === "ok") ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={formAction} className="space-y-3">
      <label htmlFor="reply" className="label">Your reply</label>
      <textarea id="reply" name="body" required rows={5} className="input" />
      <FieldError errors={state?.errors?.body} />
      {state?.message && state.message !== "ok" && <p className="text-sm text-brick">{state.message}</p>}
      <button disabled={pending} className="btn-primary">{pending ? "Posting…" : "Post reply"}</button>
    </form>
  );
}

export function EditPostForm({ action, body }: { action: Action; body: string }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-3">
      <label htmlFor="body" className="label">Message</label>
      <textarea id="body" name="body" required rows={8} defaultValue={body} className="input" />
      <FieldError errors={state?.errors?.body} />
      {state?.message && <p className="text-sm text-brick">{state.message}</p>}
      <button disabled={pending} className="btn-primary">{pending ? "Saving…" : "Save changes"}</button>
    </form>
  );
}
