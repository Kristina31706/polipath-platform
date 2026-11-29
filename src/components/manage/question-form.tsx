"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { saveQuestion } from "@/app/actions/manage";
import type { FormState } from "@/lib/validation";
import { MarkdownEditor } from "./markdown-editor";

type ChoiceDraft = { key: string; id?: string; text: string; isCorrect: boolean };

export type QuestionValues = {
  type: "SINGLE" | "MULTIPLE";
  text: string;
  explanation: string;
  points: number;
  choices: { id: string; text: string; isCorrect: boolean }[];
};

let counter = 0;
const newKey = () => `new-${counter++}`;

export function QuestionForm({ lessonId, courseId, questionId, values }: { lessonId: string; courseId: string; questionId: string | null; values?: QuestionValues }) {
  const [type, setType] = useState<"SINGLE" | "MULTIPLE">(values?.type ?? "SINGLE");
  const [text, setText] = useState(values?.text ?? "");
  const [explanation, setExplanation] = useState(values?.explanation ?? "");
  const [points, setPoints] = useState(String(values?.points ?? 1));
  const [choices, setChoices] = useState<ChoiceDraft[]>(
    values?.choices.map((c) => ({ ...c, key: c.id })) ??
      Array.from({ length: 4 }, () => ({ key: newKey(), text: "", isCorrect: false })),
  );
  const [state, setState] = useState<FormState>();
  const [pending, startTransition] = useTransition();

  const update = (key: string, patch: Partial<ChoiceDraft>) => setChoices((cs) => cs.map((c) => (c.key === key ? { ...c, ...patch } : c)));
  const markCorrect = (key: string, checked: boolean) =>
    setChoices((cs) => cs.map((c) => (type === "SINGLE" ? { ...c, isCorrect: c.key === key } : c.key === key ? { ...c, isCorrect: checked } : c)));

  function changeType(next: "SINGLE" | "MULTIPLE") {
    setType(next);
    if (next === "SINGLE") {
      // Keep only the first ticked option as correct.
      setChoices((cs) => {
        const first = cs.findIndex((c) => c.isCorrect);
        return cs.map((c, i) => ({ ...c, isCorrect: i === first }));
      });
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await saveQuestion(lessonId, questionId, {
        type,
        text,
        explanation,
        points: Number(points),
        // Empty rows at the end are ignored so teachers do not have to remove them.
        choices: choices.filter((c) => c.text.trim() || c.isCorrect).map((c) => ({ id: c.id, text: c.text, isCorrect: c.isCorrect })),
      });
      setState(result);
    });
  }

  const allErrors = state?.errors ? Object.values(state.errors).flatMap((e) => e ?? []) : [];

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label className="label">Question</label>
        <MarkdownEditor value={text} onChange={setText} courseId={courseId} rows={5} placeholder="Write the question. Use “Insert image” for drawings or diagrams." />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <span className="label">How many answers are correct?</span>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2"><input type="radio" name="qtype" checked={type === "SINGLE"} onChange={() => changeType("SINGLE")} /> One correct answer</label>
            <label className="flex items-center gap-2"><input type="radio" name="qtype" checked={type === "MULTIPLE"} onChange={() => changeType("MULTIPLE")} /> Several correct answers</label>
          </div>
        </div>
        <div>
          <label htmlFor="points" className="label">Points</label>
          <input id="points" type="number" min={0.25} max={100} step={0.25} value={points} onChange={(e) => setPoints(e.target.value)} className="input" />
        </div>
      </div>

      <fieldset>
        <legend className="label">Answer options <span className="font-normal text-ink-2">(tick the correct {type === "SINGLE" ? "one" : "ones"})</span></legend>
        <div className="space-y-2">
          {choices.map((c, i) => (
            <div key={c.key} className="flex items-center gap-2">
              <input
                type={type === "SINGLE" ? "radio" : "checkbox"}
                name="correct"
                aria-label={`Option ${i + 1} is correct`}
                checked={c.isCorrect}
                onChange={(e) => markCorrect(c.key, e.target.checked)}
                className="h-5 w-5 shrink-0 accent-[var(--ok)]"
              />
              <input
                aria-label={`Option ${i + 1}`}
                value={c.text}
                onChange={(e) => update(c.key, { text: e.target.value })}
                placeholder={`Option ${i + 1}`}
                className={`input ${c.isCorrect ? "border-ok" : ""}`}
              />
              <button type="button" aria-label={`Remove option ${i + 1}`} className="shrink-0 px-2 text-ink-2 hover:text-brick disabled:opacity-30" disabled={choices.length <= 2} onClick={() => setChoices((cs) => cs.filter((x) => x.key !== c.key))}>
                ✕
              </button>
            </div>
          ))}
        </div>
        {choices.length < 10 && (
          <button type="button" className="mt-2 text-sm font-medium underline underline-offset-2" onClick={() => setChoices((cs) => [...cs, { key: newKey(), text: "", isCorrect: false }])}>
            + Add an option
          </button>
        )}
      </fieldset>

      <div>
        <label className="label">Explanation <span className="font-normal text-ink-2">(optional, shown to students after they submit)</span></label>
        <MarkdownEditor value={explanation} onChange={setExplanation} courseId={courseId} rows={3} />
      </div>

      {allErrors.length > 0 && (
        <ul className="rounded-lg bg-brick/10 px-4 py-3 text-sm text-brick-2" role="alert">
          {allErrors.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}
      {state?.message && <p className="text-sm text-brick">{state.message}</p>}

      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-primary">{pending ? "Saving…" : "Save question"}</button>
        <Link href={`/manage/lessons/${lessonId}#questions`} className="btn-ghost">Cancel</Link>
      </div>
    </form>
  );
}
