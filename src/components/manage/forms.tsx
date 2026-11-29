"use client";

import { useRouter } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import type { FormState } from "@/lib/validation";
import { FieldError } from "@/components/ui";
import { MarkdownEditor } from "./markdown-editor";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

function Status({ state }: { state: FormState }) {
  if (!state?.message) return null;
  const ok = !state.errors && /saved|can now/i.test(state.message);
  return <span className={`text-sm ${ok ? "text-ok" : "text-brick"}`} aria-live="polite">{state.message}</span>;
}

// ---------- Course ----------

export type CourseValues = {
  title: string;
  summary: string;
  description: string;
  programmeId: string;
  year: number | null;
  semester: number | null;
  credits: number | null;
  published: boolean;
};

export function CourseForm({
  action,
  values,
  programmes,
  courseId,
  submitLabel,
}: {
  action: Action;
  values?: CourseValues;
  programmes: { id: string; name: string }[];
  courseId?: string;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="title" className="label">Course title</label>
        <input id="title" name="title" required maxLength={120} defaultValue={values?.title} className="input" />
        <FieldError errors={state?.errors?.title} />
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label htmlFor="programmeId" className="label">Programme</label>
          <select id="programmeId" name="programmeId" required defaultValue={values?.programmeId ?? ""} className="input">
            <option value="" disabled>Choose…</option>
            {programmes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <FieldError errors={state?.errors?.programmeId} />
        </div>
        <div>
          <label htmlFor="year" className="label">Year</label>
          <select id="year" name="year" defaultValue={values?.year ?? 1} className="input">
            <option value="1">Year 1</option>
            <option value="2">Year 2</option>
            <option value="3">Year 3</option>
          </select>
        </div>
        <div>
          <label htmlFor="semester" className="label">Semester</label>
          <select id="semester" name="semester" defaultValue={values?.semester ?? ""} className="input">
            <option value="">Not set</option>
            <option value="1">Semester 1</option>
            <option value="2">Semester 2</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="summary" className="label">Short summary <span className="font-normal text-ink-2">(one or two sentences, shown on course cards)</span></label>
        <input id="summary" name="summary" maxLength={300} defaultValue={values?.summary} className="input" />
        <FieldError errors={state?.errors?.summary} />
      </div>
      {courseId && (
        <div>
          <label className="label">About this course <span className="font-normal text-ink-2">(optional, shown at the top of the course page)</span></label>
          <MarkdownEditor name="description" defaultValue={values?.description} courseId={courseId} rows={6} />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-4">
        <div>
          <label htmlFor="credits" className="label">Credits (ECTS)</label>
          <input id="credits" name="credits" type="number" min={1} max={60} defaultValue={values?.credits ?? ""} className="input" />
          <FieldError errors={state?.errors?.credits} />
        </div>
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="published" defaultChecked={values?.published ?? false} className="h-4 w-4" />
        <span><strong>Published</strong> <span className="text-ink-2">(students can see this course)</span></span>
      </label>
      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-primary">{pending ? "Saving…" : submitLabel}</button>
        <Status state={state} />
      </div>
    </form>
  );
}

// ---------- Lesson ----------

export function LessonForm({
  action,
  courseId,
  isQuiz,
  values,
}: {
  action: Action;
  courseId: string;
  isQuiz: boolean;
  values: { title: string; body: string; videoUrl: string; durationMinutes: number | null; isFreePreview: boolean; published: boolean };
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="title" className="label">Title</label>
        <input id="title" name="title" required maxLength={120} defaultValue={values.title} className="input" />
        <FieldError errors={state?.errors?.title} />
      </div>
      <div>
        <label className="label">{isQuiz ? "Introduction shown before the quiz starts" : "Lesson text"}</label>
        <MarkdownEditor name="body" defaultValue={values.body} courseId={courseId} rows={isQuiz ? 5 : 18} placeholder={isQuiz ? "Optional instructions for students." : "Write the lesson here. Use the buttons for headings, lists, links and images."} />
        <FieldError errors={state?.errors?.body} />
      </div>
      {!isQuiz && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="videoUrl" className="label">YouTube or Vimeo link <span className="font-normal text-ink-2">(optional)</span></label>
            <input id="videoUrl" name="videoUrl" defaultValue={values.videoUrl} className="input" placeholder="https://www.youtube.com/watch?v=…" />
            <FieldError errors={state?.errors?.videoUrl} />
          </div>
          <div>
            <label htmlFor="durationMinutes" className="label">Length in minutes</label>
            <input id="durationMinutes" name="durationMinutes" type="number" min={1} max={600} defaultValue={values.durationMinutes ?? ""} className="input" />
          </div>
        </div>
      )}
      <div className="space-y-2">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="published" defaultChecked={values.published} className="h-4 w-4" />
          <span><strong>Published</strong> <span className="text-ink-2">(students can see it)</span></span>
        </label>
        {!isQuiz && (
          <label className="flex items-center gap-2">
            <input type="checkbox" name="isFreePreview" defaultChecked={values.isFreePreview} className="h-4 w-4" />
            <span><strong>Free preview</strong> <span className="text-ink-2">(visitors without an account can read it)</span></span>
          </label>
        )}
      </div>
      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-primary">{pending ? "Saving…" : "Save"}</button>
        <Status state={state} />
      </div>
    </form>
  );
}

// ---------- Quiz settings ----------

export function QuizSettingsForm({
  action,
  values,
}: {
  action: Action;
  values: { timeLimitMinutes: number | null; maxAttempts: number | null; passPercent: number; wrongPenalty: number; shuffleQuestions: boolean; shuffleChoices: boolean; showAnswers: boolean };
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-4">
        <div>
          <label htmlFor="timeLimitMinutes" className="label">Time limit (minutes)</label>
          <input id="timeLimitMinutes" name="timeLimitMinutes" type="number" min={1} max={600} defaultValue={values.timeLimitMinutes ?? ""} placeholder="No limit" className="input" />
          <FieldError errors={state?.errors?.timeLimitMinutes} />
        </div>
        <div>
          <label htmlFor="maxAttempts" className="label">Attempts allowed</label>
          <input id="maxAttempts" name="maxAttempts" type="number" min={1} max={100} defaultValue={values.maxAttempts ?? ""} placeholder="Unlimited" className="input" />
          <FieldError errors={state?.errors?.maxAttempts} />
        </div>
        <div>
          <label htmlFor="passPercent" className="label">Pass mark (%)</label>
          <input id="passPercent" name="passPercent" type="number" min={0} max={100} required defaultValue={values.passPercent} className="input" />
          <FieldError errors={state?.errors?.passPercent} />
        </div>
        <div>
          <label htmlFor="wrongPenalty" className="label">Penalty per wrong answer</label>
          <input id="wrongPenalty" name="wrongPenalty" type="number" min={0} max={10} step={0.05} defaultValue={values.wrongPenalty} className="input" />
          <FieldError errors={state?.errors?.wrongPenalty} />
        </div>
      </div>
      <p className="text-sm text-ink-2">Penalty: points taken away for each wrong answer, for example 0.25. Leave 0 for no penalty. Blank answers never lose points.</p>
      <div className="space-y-2">
        <label className="flex items-center gap-2"><input type="checkbox" name="shuffleQuestions" defaultChecked={values.shuffleQuestions} className="h-4 w-4" /> Show the questions in a different order to each student</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="shuffleChoices" defaultChecked={values.shuffleChoices} className="h-4 w-4" /> Shuffle the answer options</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="showAnswers" defaultChecked={values.showAnswers} className="h-4 w-4" /> Show correct answers and explanations after submitting</label>
      </div>
      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-secondary">{pending ? "Saving…" : "Save quiz settings"}</button>
        <Status state={state} />
      </div>
    </form>
  );
}

// ---------- Small helpers ----------

export function AddTeacherForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="mt-3">
      <label htmlFor="teacher-email" className="label">Add a teacher by email</label>
      <div className="flex gap-2">
        <input id="teacher-email" name="email" type="email" required className="input" placeholder="teacher@example.com" />
        <button disabled={pending} className="btn-ghost shrink-0">Add</button>
      </div>
      <div className="mt-1"><Status state={state} /></div>
    </form>
  );
}

/** Uploads lesson files one by one, with a progress bar. */
export function FileUploader({ lessonId, maxMb }: { lessonId: string; maxMb: number }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ name: string; percent: number } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  function uploadOne(file: File) {
    return new Promise<void>((resolve, reject) => {
      // XMLHttpRequest is used because it reports upload progress.
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", `/api/uploads?lessonId=${encodeURIComponent(lessonId)}&name=${encodeURIComponent(file.name)}`);
      xhr.upload.onprogress = (e) => e.lengthComputable && setProgress({ name: file.name, percent: Math.round((e.loaded / e.total) * 100) });
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) return resolve();
        let message = "Upload failed.";
        try {
          message = JSON.parse(xhr.responseText).error ?? message;
        } catch {
          /* keep the default message */
        }
        reject(new Error(`${file.name}: ${message}`));
      };
      xhr.onerror = () => reject(new Error(`${file.name}: the connection was interrupted.`));
      xhr.send(file);
    });
  }

  async function onFiles(files: FileList) {
    const failed: string[] = [];
    for (const file of Array.from(files)) {
      if (file.size > maxMb * 1024 * 1024) {
        failed.push(`${file.name}: larger than ${maxMb} MB.`);
        continue;
      }
      setProgress({ name: file.name, percent: 0 });
      try {
        await uploadOne(file);
      } catch (e) {
        failed.push(e instanceof Error ? e.message : `${file.name}: upload failed.`);
      }
    }
    setProgress(null);
    setErrors(failed);
    if (input.current) input.current.value = "";
    router.refresh();
  }

  return (
    <div>
      <input ref={input} type="file" multiple hidden onChange={(e) => e.target.files?.length && onFiles(e.target.files)} />
      <button type="button" className="btn-secondary" disabled={!!progress} onClick={() => input.current?.click()}>
        {progress ? "Uploading…" : "Upload files"}
      </button>
      <span className="ml-3 text-sm text-ink-2">PDF, images, video (mp4), audio, Office files, zip, dwg. Up to {maxMb} MB each.</span>
      {progress && (
        <div className="mt-3">
          <p className="text-sm">{progress.name} · {progress.percent}%</p>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper-2"><div className="h-full bg-brick" style={{ width: `${progress.percent}%` }} /></div>
        </div>
      )}
      {errors.map((e) => <p key={e} className="mt-2 text-sm text-brick">{e}</p>)}
    </div>
  );
}
