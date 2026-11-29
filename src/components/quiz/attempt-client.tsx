"use client";

import { useEffect, useRef, useState } from "react";
import { saveAnswer } from "@/app/actions/quiz";

/**
 * Wraps the quiz questions. Saves each answer as soon as it changes, shows a
 * countdown, and submits the form automatically when the time is up.
 */
export function AttemptForm({
  attemptId,
  deadline,
  action,
  children,
}: {
  attemptId: string;
  deadline: string | null;
  action: (formData: FormData) => void | Promise<void>;
  children: React.ReactNode;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [answered, setAnswered] = useState<number | null>(null);
  const [total, setTotal] = useState(0);

  const count = () => {
    const form = formRef.current;
    if (!form) return;
    const groups = form.querySelectorAll<HTMLFieldSetElement>("fieldset[data-question]");
    let n = 0;
    groups.forEach((g) => {
      if (g.querySelector("input:checked")) n++;
    });
    setTotal(groups.length);
    setAnswered(n);
  };

  useEffect(count, []);

  async function onChange(e: React.ChangeEvent<HTMLFormElement>) {
    const input = e.target as unknown as HTMLInputElement;
    const group = input.closest<HTMLFieldSetElement>("fieldset[data-question]");
    if (!group) return;
    count();
    const questionId = group.dataset.question!;
    const choiceIds = Array.from(group.querySelectorAll<HTMLInputElement>("input:checked")).map((i) => i.value);
    setStatus("saving");
    try {
      const res = await saveAnswer(attemptId, questionId, choiceIds);
      if (res.ok) setStatus("saved");
      else if (res.reason === "closed") formRef.current?.requestSubmit();
      else setStatus("error");
    } catch {
      setStatus("error");
    }
  }

  function clearQuestion(e: React.MouseEvent<HTMLFormElement>) {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-clear]");
    if (!button) return;
    const group = button.closest<HTMLFieldSetElement>("fieldset[data-question]");
    if (!group) return;
    group.querySelectorAll<HTMLInputElement>("input:checked").forEach((i) => (i.checked = false));
    count();
    setStatus("saving");
    saveAnswer(attemptId, group.dataset.question!, [])
      .then((r) => setStatus(r.ok ? "saved" : "error"))
      .catch(() => setStatus("error"));
  }

  return (
    <form ref={formRef} action={action} onChange={onChange} onClick={clearQuestion}>
      <div className="sticky top-[57px] z-10 -mx-4 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur sm:top-[61px]">
        <p className="text-sm text-ink-2">
          {answered !== null && (
            <>
              <strong className="text-ink">{answered}</strong> of {total} answered
            </>
          )}
          <span className="ml-3" aria-live="polite">
            {status === "saving" && "Saving…"}
            {status === "saved" && "Saved ✓"}
            {status === "error" && <span className="text-brick">Not saved. Check your connection; your answers are also sent when you submit.</span>}
          </span>
        </p>
        {deadline && <Countdown deadline={deadline} onExpire={() => formRef.current?.requestSubmit()} />}
      </div>
      {children}
    </form>
  );
}

function Countdown({ deadline, onExpire }: { deadline: string; onExpire: () => void }) {
  const end = new Date(deadline).getTime();
  const [left, setLeft] = useState<number | null>(null);
  const fired = useRef(false);

  useEffect(() => {
    const tick = () => {
      const ms = end - Date.now();
      setLeft(Math.max(0, ms));
      if (ms <= 0 && !fired.current) {
        fired.current = true;
        onExpire();
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
    // onExpire is stable enough for this component's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [end]);

  if (left === null) return <span className="font-mono text-sm text-ink-2">--:--</span>;
  const s = Math.ceil(left / 1000);
  const text = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  return (
    <span
      role="timer"
      aria-label="Time left"
      className={`rounded-full px-3 py-1 font-mono text-sm font-medium ${s <= 60 ? "bg-brick text-white" : "bg-ink text-paper"}`}
    >
      {text}
    </span>
  );
}

/** Asks before submitting when some questions are still blank. */
export function SubmitQuizButton() {
  return (
    <button
      className="btn-primary"
      onClick={(e) => {
        const form = e.currentTarget.form;
        if (!form) return;
        const groups = Array.from(form.querySelectorAll("fieldset[data-question]"));
        const blank = groups.filter((g) => !g.querySelector("input:checked")).length;
        const message = blank
          ? `You left ${blank} question${blank === 1 ? "" : "s"} blank. Submit anyway?`
          : "Submit your answers? You cannot change them afterwards.";
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      Submit quiz
    </button>
  );
}
