import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { startAttempt, submitAttempt } from "@/app/actions/quiz";
import { AttemptForm, SubmitQuizButton } from "@/components/quiz/attempt-client";
import { Markdown } from "@/components/markdown";
import { Badge, Card } from "@/components/ui";
import { db } from "@/lib/db";
import { canManageCourse } from "@/lib/permissions";
import { finalizeAttempt, formatScore, isPastDeadline, SUBMIT_GRACE_SECONDS } from "@/lib/quiz";
import { judgeQuestion, seededShuffle } from "@/lib/quiz-grading";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Quiz" };

async function loadAttempt(id: string) {
  return db.quizAttempt.findUnique({
    where: { id },
    include: {
      answers: true,
      user: { select: { name: true } },
      quiz: {
        include: {
          lesson: { select: { id: true, title: true, section: { select: { courseId: true, course: { select: { slug: true, title: true } } } } } },
          questions: { include: { choices: { orderBy: { position: "asc" } } } },
        },
      },
    },
  });
}

export default async function AttemptPage({ params }: PageProps<"/attempts/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/attempts/${id}`);
  let attempt = await loadAttempt(id);
  if (!attempt) notFound();

  const isOwner = attempt.userId === user.id;
  const isManager = !isOwner && (await canManageCourse(user, attempt.quiz.lesson.section.courseId));
  if (!isOwner && !isManager) notFound();

  // Time ran out without a submission: grade what was saved.
  if (!attempt.submittedAt && isPastDeadline(attempt.deadlineAt, SUBMIT_GRACE_SECONDS)) {
    await finalizeAttempt(attempt.id);
    attempt = (await loadAttempt(id))!;
  }

  const { quiz } = attempt;
  const lessonUrl = `/courses/${quiz.lesson.section.course.slug}/lessons/${quiz.lesson.id}`;
  const byId = new Map(quiz.questions.map((q) => [q.id, q]));
  const questions = attempt.questionIds.map((qid) => byId.get(qid)).filter((q) => q !== undefined);
  const answers = new Map(attempt.answers.map((a) => [a.questionId, a.choiceIds]));
  const orderChoices = <T extends { id: string }>(questionId: string, choices: T[]) =>
    quiz.shuffleChoices ? seededShuffle(choices, `${attempt.id}:${questionId}`) : choices;

  // ---------- In progress ----------
  if (!attempt.submittedAt) {
    if (!isOwner) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-10">
          <Card><p className="text-ink-2">{attempt.user.name} has not submitted this attempt yet.</p></Card>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <p className="eyebrow">{quiz.lesson.section.course.title}</p>
        <h1 className="mt-1 mb-4 font-serif text-3xl font-bold">{quiz.lesson.title}</h1>
        <AttemptForm attemptId={attempt.id} deadline={attempt.deadlineAt?.toISOString() ?? null} action={submitAttempt.bind(null, attempt.id)}>
          <ol className="space-y-5">
            {questions.map((q, i) => {
              const picked = new Set(answers.get(q.id) ?? []);
              return (
                <li key={q.id}>
                  <Card>
                    <fieldset data-question={q.id}>
                      <legend className="eyebrow mb-2 flex w-full items-center justify-between">
                        <span>
                          Question {i + 1} of {questions.length}
                          {q.type === "MULTIPLE" && " · select all that apply"}
                        </span>
                        <span>{formatScore(q.points)} pt</span>
                      </legend>
                      <input type="hidden" name={`shown_${q.id}`} value="1" />
                      <Markdown>{q.text}</Markdown>
                      <div className="mt-4 space-y-2">
                        {orderChoices(q.id, q.choices).map((c) => (
                          <label key={c.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white px-4 py-3 hover:border-ink-2 has-[:checked]:border-ink has-[:checked]:bg-sky-2">
                            <input
                              type={q.type === "SINGLE" ? "radio" : "checkbox"}
                              name={`q_${q.id}`}
                              value={c.id}
                              defaultChecked={picked.has(c.id)}
                              className="mt-1 h-4 w-4 accent-[var(--ink)]"
                            />
                            <span>{c.text}</span>
                          </label>
                        ))}
                      </div>
                      {q.type === "SINGLE" && (
                        <button type="button" data-clear className="mt-3 text-sm text-ink-2 underline underline-offset-2">
                          Clear my answer
                        </button>
                      )}
                    </fieldset>
                  </Card>
                </li>
              );
            })}
          </ol>
          <div className="mt-6 flex items-center justify-between gap-3">
            <p className="text-sm text-ink-2">
              {quiz.wrongPenalty > 0
                ? `A wrong answer costs ${formatScore(quiz.wrongPenalty)} point. A blank answer costs nothing.`
                : "There is no penalty for wrong answers."}
            </p>
            <SubmitQuizButton />
          </div>
        </AttemptForm>
      </div>
    );
  }

  // ---------- Results ----------
  const percent = attempt.maxScore ? Math.round(((attempt.score ?? 0) / attempt.maxScore) * 100) : 0;
  const judged = questions.map((q) => ({
    q,
    result: judgeQuestion(
      { id: q.id, points: q.points, correctChoiceIds: q.choices.filter((c) => c.isCorrect).map((c) => c.id) },
      answers.get(q.id) ?? [],
    ),
  }));
  const tally = { correct: 0, wrong: 0, blank: 0 };
  for (const j of judged) tally[j.result]++;
  const minutes = Math.max(1, Math.round((attempt.submittedAt.getTime() - attempt.startedAt.getTime()) / 60_000));
  const showAnswers = quiz.showAnswers || isManager;
  const used = isOwner ? await db.quizAttempt.count({ where: { quizId: quiz.id, userId: user.id } }) : 0;
  const canRetry = isOwner && (!quiz.maxAttempts || used < quiz.maxAttempts);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href={lessonUrl} className="text-sm text-ink-2 hover:text-ink">← {quiz.lesson.title}</Link>
      <Card className={`mt-3 text-center ${attempt.passed ? "border-ok" : ""}`}>
        <p className="eyebrow">{isOwner ? "Your result" : `Result of ${attempt.user.name}`}</p>
        <p className="mt-2 font-serif text-6xl font-bold">{percent}%</p>
        <p className="mt-1 text-ink-2">
          {formatScore(attempt.score)} of {formatScore(attempt.maxScore)} points · pass mark {quiz.passPercent}%
        </p>
        <p className="mt-3">
          {attempt.passed ? <Badge tone="ok">Passed</Badge> : <Badge tone="brick">Not passed yet</Badge>}
        </p>
        <p className="mt-4 text-sm text-ink-2">
          {tally.correct} correct · {tally.wrong} wrong · {tally.blank} blank · about {minutes} min
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {canRetry && (
            <form action={startAttempt.bind(null, quiz.lesson.id)}>
              <button className="btn-primary">Try again</button>
            </form>
          )}
          <Link href={lessonUrl} className="btn-ghost">Back to the course</Link>
        </div>
      </Card>

      {showAnswers ? (
        <ol className="mt-6 space-y-5">
          {judged.map(({ q, result }, i) => {
            const picked = new Set(answers.get(q.id) ?? []);
            return (
              <li key={q.id}>
                <Card>
                  <div className="eyebrow mb-2 flex items-center justify-between">
                    <span>Question {i + 1}</span>
                    {result === "correct" ? <Badge tone="ok">Correct</Badge> : result === "wrong" ? <Badge tone="brick">Wrong</Badge> : <Badge>Blank</Badge>}
                  </div>
                  <Markdown>{q.text}</Markdown>
                  <ul className="mt-4 space-y-2">
                    {orderChoices(q.id, q.choices).map((c) => {
                      const chosen = picked.has(c.id);
                      const style = c.isCorrect ? "border-ok bg-ok/10" : chosen ? "border-brick bg-brick/10" : "border-line bg-white";
                      return (
                        <li key={c.id} className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 ${style}`}>
                          <span>{c.text}</span>
                          <span className="shrink-0 text-sm font-medium">
                            {c.isCorrect && <span className="text-ok">✓ Correct answer</span>}
                            {chosen && !c.isCorrect && <span className="text-brick">✗ Your answer</span>}
                            {chosen && c.isCorrect && <span className="text-ok"> · your answer</span>}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  {q.explanation && (
                    <div className="mt-4 rounded-xl bg-paper-2 px-4 py-3 text-sm">
                      <p className="mb-1 font-semibold">Explanation</p>
                      <Markdown>{q.explanation}</Markdown>
                    </div>
                  )}
                </Card>
              </li>
            );
          })}
        </ol>
      ) : (
        <Card className="mt-6"><p className="text-ink-2">The teacher has chosen not to show the correct answers for this quiz.</p></Card>
      )}
    </div>
  );
}
