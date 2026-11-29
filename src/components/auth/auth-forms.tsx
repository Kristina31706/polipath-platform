"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, requestPasswordReset, signup } from "@/app/actions/auth";
import type { FormState } from "@/lib/validation";
import { FieldError } from "@/components/ui";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" defaultValue={state?.values?.email} />
        <FieldError errors={state?.errors?.email} />
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="password" className="label">Password</label>
          <Link href="/forgot-password" className="text-sm text-ink-2 underline underline-offset-2 hover:text-ink">Forgot it?</Link>
        </div>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
        <FieldError errors={state?.errors?.password} />
      </div>
      {state?.message && <p className="text-sm text-brick">{state.message}</p>}
      <button disabled={pending} className="btn-primary w-full">{pending ? "Signing in…" : "Sign in"}</button>
      <p className="text-center text-sm text-ink-2">
        New here? <Link href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"} className="font-semibold text-brick">Create a free account</Link>
      </p>
    </form>
  );
}

export function SignupForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signup, undefined);
  return (
    <form action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label htmlFor="name" className="label">Your name</label>
        <input id="name" name="name" autoComplete="name" required className="input" defaultValue={state?.values?.name} />
        <FieldError errors={state?.errors?.name} />
      </div>
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" defaultValue={state?.values?.email} />
        <FieldError errors={state?.errors?.email} />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} className="input" />
        <p className="mt-1 text-xs text-ink-2">At least 8 characters, with a letter and a number.</p>
        <FieldError errors={state?.errors?.password} />
      </div>
      <div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="terms" required className="mt-1" />
          <span>
            I agree to the <Link href="/terms" target="_blank" className="font-semibold underline underline-offset-2">terms of use</Link> and
            have read the <Link href="/privacy" target="_blank" className="font-semibold underline underline-offset-2">privacy policy</Link>.
          </span>
        </label>
        <FieldError errors={state?.errors?.terms} />
      </div>
      {state?.message && <p className="text-sm text-brick">{state.message}</p>}
      <button disabled={pending} className="btn-primary w-full">{pending ? "Creating account…" : "Create account"}</button>
      <p className="text-center text-sm text-ink-2">
        Already have an account? <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-semibold text-brick">Sign in</Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, undefined);
  if (state?.message && !state.errors) {
    return (
      <div className="space-y-4">
        <p role="status" className="rounded-lg bg-paper-2 px-4 py-3 text-sm">{state.message}</p>
        <Link href="/login" className="btn-ghost w-full">Back to sign in</Link>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
        <FieldError errors={state?.errors?.email} />
      </div>
      <button disabled={pending} className="btn-primary w-full">{pending ? "Sending…" : "Send me the link"}</button>
      <p className="text-center text-sm text-ink-2">
        Remembered it? <Link href="/login" className="font-semibold text-brick">Sign in</Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ action }: { action: (state: FormState, formData: FormData) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="password" className="label">New password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} className="input" />
        <p className="mt-1 text-xs text-ink-2">At least 8 characters, with a letter and a number.</p>
        <FieldError errors={state?.errors?.password} />
      </div>
      <div>
        <label htmlFor="confirm" className="label">Repeat the new password</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className="input" />
        <FieldError errors={state?.errors?.confirm} />
      </div>
      {state?.message && (
        <p className="text-sm text-brick">
          {state.message} <Link href="/forgot-password" className="font-semibold underline">Get a new link</Link>
        </p>
      )}
      <button disabled={pending} className="btn-primary w-full">{pending ? "Saving…" : "Save new password"}</button>
    </form>
  );
}
