"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/validation";
import { FieldError } from "@/components/ui";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

function Status({ state }: { state: FormState }) {
  if (!state?.message) return null;
  const ok = !state.errors && /saved|changed/i.test(state.message);
  return <span className={`text-sm ${ok ? "text-ok" : "text-brick"}`} aria-live="polite">{state.message}</span>;
}

export function RolesForm({ action, roles, isSelf }: { action: Action; roles: string[]; isSelf: boolean }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const options = [
    ["TEACHER", "Teacher", "Can create courses and edit the courses they teach."],
    ["MODERATOR", "Moderator", "Can pin, lock and hide forum posts and handle reports."],
    ["ADMIN", "Admin", "Can do everything, including managing users."],
  ] as const;
  return (
    <form action={formAction} className="space-y-3">
      {options.map(([value, label, help]) => (
        <label key={value} className="flex items-start gap-3">
          <input type="checkbox" name={value} defaultChecked={roles.includes(value)} disabled={isSelf && value === "ADMIN"} className="mt-1 h-4 w-4" />
          {isSelf && value === "ADMIN" && <input type="hidden" name="ADMIN" value="on" />}
          <span><strong>{label}</strong><br /><span className="text-sm text-ink-2">{help}</span></span>
        </label>
      ))}
      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-primary">Save roles</button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function ResetPasswordForm({ action }: { action: (state: FormState) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction}>
      <p className="text-sm text-ink-2">Creates a temporary password and signs the user out everywhere. Send it to them privately and ask them to change it under “My account”.</p>
      <button
        disabled={pending}
        className="btn-ghost mt-3"
        onClick={(e) => {
          if (!window.confirm("Replace this user's password with a temporary one?")) e.preventDefault();
        }}
      >
        {pending ? "Working…" : "Create temporary password"}
      </button>
      {state?.message && (
        <p className="mt-3 rounded-lg bg-sky-2 px-4 py-3">
          Temporary password: <code className="select-all font-mono text-lg font-semibold">{state.message}</code>
          <br /><span className="text-sm text-ink-2">It is shown only once.</span>
        </p>
      )}
    </form>
  );
}

export function ProgrammeForm({
  action,
  values,
  submitLabel,
}: {
  action: Action;
  submitLabel: string;
  values?: { name: string; language: string; campus: string; description: string; officialUrl: string; durationYears: number; published: boolean };
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="name" className="label">Programme name</label>
        <input id="name" name="name" required maxLength={120} defaultValue={values?.name} className="input" />
        <FieldError errors={state?.errors?.name} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="language" className="label">Taught in</label>
          <select id="language" name="language" defaultValue={values?.language ?? "ENGLISH"} className="input">
            <option value="ENGLISH">English</option>
            <option value="MIXED">Italian and English</option>
          </select>
        </div>
        <div>
          <label htmlFor="durationYears" className="label">Years</label>
          <input id="durationYears" name="durationYears" type="number" min={1} max={6} defaultValue={values?.durationYears ?? 3} className="input" />
        </div>
        <div>
          <label htmlFor="campus" className="label">Campus</label>
          <input id="campus" name="campus" maxLength={120} defaultValue={values?.campus} className="input" />
        </div>
      </div>
      <div>
        <label htmlFor="description" className="label">Short description</label>
        <textarea id="description" name="description" rows={3} maxLength={2000} defaultValue={values?.description} className="input" />
      </div>
      <div>
        <label htmlFor="officialUrl" className="label">Link to the official programme page</label>
        <input id="officialUrl" name="officialUrl" defaultValue={values?.officialUrl} placeholder="https://www.polito.it/…" className="input" />
        <FieldError errors={state?.errors?.officialUrl} />
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="published" defaultChecked={values?.published ?? true} className="h-4 w-4" />
        <span><strong>Visible</strong> <span className="text-ink-2">(shown in the catalogue)</span></span>
      </label>
      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-primary">{pending ? "Saving…" : submitLabel}</button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function ForumForm({ action, values, submitLabel }: { action: Action; submitLabel: string; values?: { title: string; description: string } }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto] sm:items-start">
      <div>
        <input name="title" required maxLength={80} defaultValue={values?.title} placeholder="Forum title" aria-label="Forum title" className="input" />
        <FieldError errors={state?.errors?.title} />
      </div>
      <input name="description" maxLength={300} defaultValue={values?.description} placeholder="What is it for?" aria-label="Forum description" className="input" />
      <div className="flex items-center gap-2">
        <button disabled={pending} className="btn-ghost">{submitLabel}</button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function SettingsForm({ action, prepUrl }: { action: Action; prepUrl: string }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-3">
      <div>
        <label htmlFor="prepUrl" className="label">Link to your entrance-exam preparation site</label>
        <input id="prepUrl" name="prepUrl" defaultValue={prepUrl} placeholder="https://…" className="input" />
        <p className="mt-1 text-sm text-ink-2">Shown as a button on the “Entrance exams” page. Leave empty to show “coming soon”.</p>
        <FieldError errors={state?.errors?.prepUrl} />
      </div>
      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-primary">Save</button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function AccountProfileForm({
  action,
  values,
  universities,
}: {
  action: Action;
  values: { name: string; programmeId: string; yearOfStudy: number };
  universities: { name: string; programmes: { id: string; name: string }[] }[];
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="name" className="label">Name</label>
        <input id="name" name="name" required maxLength={80} defaultValue={values.name} className="input" />
        <FieldError errors={state?.errors?.name} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="programmeId" className="label">Programme</label>
          <select id="programmeId" name="programmeId" defaultValue={values.programmeId} className="input">
            <option value="">Not chosen</option>
            {universities.flatMap((u) => u.programmes).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <FieldError errors={state?.errors?.programmeId} />
        </div>
        <div>
          <label htmlFor="yearOfStudy" className="label">Year</label>
          <select id="yearOfStudy" name="yearOfStudy" defaultValue={String(values.yearOfStudy)} className="input">
            <option value="0">Not a student yet</option>
            <option value="1">Year 1</option>
            <option value="2">Year 2</option>
            <option value="3">Year 3</option>
          </select>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-primary">Save</button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function ChangePasswordForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="currentPassword" className="label">Current password</label>
          <input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required className="input" />
          <FieldError errors={state?.errors?.currentPassword} />
        </div>
        <div>
          <label htmlFor="newPassword" className="label">New password</label>
          <input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required minLength={8} className="input" />
          <FieldError errors={state?.errors?.newPassword} />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-primary">Change password</button>
        <Status state={state} />
      </div>
    </form>
  );
}

export function DeleteAccountForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-3">
      <p className="text-sm text-ink-2">
        Deletes your account, your course progress and your quiz results for good. Your forum posts stay, shown as written by a deleted user.
      </p>
      <div className="max-w-sm">
        <label htmlFor="delete-password" className="label">Type your password to confirm</label>
        <input id="delete-password" name="password" type="password" autoComplete="current-password" required className="input" />
        <FieldError errors={state?.errors?.password} />
      </div>
      {state?.message && <p className="text-sm text-brick">{state.message}</p>}
      <button
        disabled={pending}
        className="btn-ghost border-brick text-brick"
        onClick={(e) => {
          if (!window.confirm("Delete your account for good? This cannot be undone.")) e.preventDefault();
        }}
      >
        Delete my account
      </button>
    </form>
  );
}
