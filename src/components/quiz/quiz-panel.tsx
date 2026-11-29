import Link from "next/link";
import { startAttempt } from "@/app/actions/quiz";
import { Markdown } from "@/components/markdown";
import { Badge, Card } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { finalizeExpiredAttempts, formatScore } from "@/lib/quiz";

/** The quiz start page shown inside a lesson: rules, past attempts and the start button. */
export async function QuizPanel({ lessonId, title, intro, userId }: { lessonId: string; title: string; intro: string; userId: string }) {
  const quiz = await db.quiz.findUnique({ where: { lessonId }, include: { _count: { select: { questions: true } } } });
  if (!quiz) return null;
  await finalizeExpiredAttempts(quiz.id, userId);
  const attempts = await db.quizAttempt.findMany({ where: { quizId: quiz.id, userId }, orderBy: { startedAt: "desc" } });
  const open = attempts.find((a) => !a.submittedAt);
  const left = quiz.maxAttempts ? Math.max(0, quiz.maxAttempts - attempts.length) : null;
  const best = attempts.reduce<number | null>((m, a) => {
    if (a.score === null || !a.maxScore) return m;
    const pct = Math.round((a.score / a.maxScore) * 100);
    return m === null || pct > m ? pct : m;
  }, null);

  return (
    <Card className="p-6 sm:p-10">
      <p className="eyebrow">Quiz</p>
      <h1 className="mt-1 font-serif text-3xl font-bold">{title}</h1>
      {intro && <div className="mt-3"><Markdown>{intro}</Markdown></div>}

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl bg-paper-2 p-4 text-sm sm:grid-cols-4">
        <div><dt className="text-ink-2">Questions</dt><dd className="text-lg font-semibold">{quiz._count.questions}</dd></div>
        <div><dt className="text-ink-2">Time limit</dt><dd className="text-lg font-semibold">{quiz.timeLimitMinutes ? `${quiz.timeLimitMinutes} min` : "None"}</dd></div>
        <div><dt className="text-ink-2">Pass mark</dt><dd className="text-lg font-semibold">{quiz.passPercent}%</dd></div>
        <div><dt className="text-ink-2">Attempts</dt><dd className="text-lg font-semibold">{quiz.maxAttempts ? `${attempts.length} of ${quiz.maxAttempts}` : "Unlimited"}</dd></div>
      </dl>
      <p className="mt-3 text-sm text-ink-2">
        {quiz.wrongPenalty > 0
          ? `Scoring: a wrong answer costs ${formatScore(quiz.wrongPenalty)} point, a blank answer costs nothing.`
          : "Scoring: no penalty for wrong answers."}
        {quiz.timeLimitMinutes ? " The timer starts when you begin and cannot be paused." : ""}
      </p>

      <div className="mt-6">
        {quiz._count.questions === 0 ? (
          <p className="text-ink-2">This quiz has no questions yet.</p>
        ) : open ? (
          <Link href={`/attempts/${open.id}`} className="btn-primary">Continue your attempt</Link>
        ) : left === 0 ? (
          <p className="text-ink-2">You have used all your attempts.</p>
        ) : (
          <form action={startAttempt.bind(null, lessonId)}>
            <button className="btn-primary">{attempts.length ? "Start a new attempt" : "Start quiz"}</button>
          </form>
        )}
      </div>

      {attempts.some((a) => a.submittedAt) && (
        <div className="mt-8 border-t border-line pt-6">
          <h2 className="font-serif text-lg font-bold">
            Your attempts {best !== null && <span className="ml-2 text-sm font-normal text-ink-2">best {best}%</span>}
          </h2>
          <ul className="mt-2 divide-y divide-line">
            {attempts.filter((a) => a.submittedAt).map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>{formatDate(a.startedAt)}</span>
                <span className="flex items-center gap-3">
                  {formatScore(a.score)} / {formatScore(a.maxScore)}
                  {a.passed ? <Badge tone="ok">Passed</Badge> : <Badge tone="brick">Not passed</Badge>}
                  <Link href={`/attempts/${a.id}`} className="underline underline-offset-2">Review</Link>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
