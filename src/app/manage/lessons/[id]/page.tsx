import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteAttachment, deleteLesson, deleteQuestion, moveQuestion, updateLesson, updateQuizSettings } from "@/app/actions/manage";
import { ConfirmButton } from "@/components/manage/confirm-button";
import { FileUploader, LessonForm, QuizSettingsForm } from "@/components/manage/forms";
import { Badge, Card } from "@/components/ui";
import { db } from "@/lib/db";
import { formatBytes } from "@/lib/format";
import { requireLessonManager } from "@/lib/permissions";
import { formatScore } from "@/lib/quiz";
import { MAX_ATTACHMENT_BYTES } from "@/lib/storage";

export const metadata: Metadata = { title: "Edit" };

const arrow = "flex h-7 w-7 items-center justify-center rounded-md border border-line bg-white text-sm hover:border-ink-2 disabled:opacity-30";

/** First line of a question without Markdown symbols, for the list. */
const plain = (markdown: string) => markdown.replace(/!\[[^\]]*\]\([^)]*\)/g, "[image]").replace(/[*_#>`]/g, "").replace(/\s+/g, " ").trim().slice(0, 140);

export default async function ManageLessonPage({ params }: PageProps<"/manage/lessons/[id]">) {
  const { id } = await params;
  const { courseId, courseSlug } = await requireLessonManager(id);
  const lesson = await db.lesson.findUnique({
    where: { id },
    include: {
      attachments: { orderBy: { createdAt: "asc" } },
      section: { select: { title: true, course: { select: { title: true } } } },
      quiz: { include: { questions: { orderBy: { position: "asc" }, include: { choices: { orderBy: { position: "asc" } } } }, _count: { select: { attempts: true } } } },
    },
  });
  if (!lesson) notFound();
  const isQuiz = lesson.kind === "QUIZ";
  const quiz = lesson.quiz;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/manage/courses/${courseId}`} className="text-sm text-ink-2 hover:text-ink">← {lesson.section.course.title}</Link>
        <div className="flex gap-2">
          {isQuiz && <Link href={`/manage/lessons/${id}/results`} className="btn-ghost">Results ({quiz?._count.attempts ?? 0})</Link>}
          <Link href={`/courses/${courseSlug}/lessons/${id}`} className="btn-ghost">View as student →</Link>
        </div>
      </div>
      <p className="eyebrow mt-4">{lesson.section.title} · {isQuiz ? "Quiz" : "Lesson"}</p>
      <h1 className="mt-1 mb-6 flex flex-wrap items-center gap-3 font-serif text-3xl font-bold">
        {lesson.title}
        {lesson.published ? <Badge tone="ok">Published</Badge> : <Badge>Hidden</Badge>}
      </h1>

      <Card>
        <LessonForm
          action={updateLesson.bind(null, id)}
          courseId={courseId}
          isQuiz={isQuiz}
          values={{
            title: lesson.title,
            body: lesson.body,
            videoUrl: lesson.videoUrl ?? "",
            durationMinutes: lesson.durationMinutes,
            isFreePreview: lesson.isFreePreview,
            published: lesson.published,
          }}
        />
      </Card>

      {!isQuiz && (
        <>
          <h2 className="mt-10 mb-3 font-serif text-2xl font-bold">Files and videos</h2>
          <Card>
            <ul className="mb-4 divide-y divide-line">
              {lesson.attachments.length === 0 && <li className="py-2 text-sm text-ink-2">No files yet. Uploaded videos play inside the lesson; other files appear under “Materials”.</li>}
              {lesson.attachments.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                  <a href={`/files/${a.id}`} target="_blank" rel="noreferrer" className="min-w-0 truncate font-medium hover:text-brick">{a.name}</a>
                  <span className="flex items-center gap-4 text-sm text-ink-2">
                    {formatBytes(a.sizeBytes)}
                    <form action={deleteAttachment.bind(null, a.id)}>
                      <ConfirmButton message={`Delete the file “${a.name}”?`}>Delete</ConfirmButton>
                    </form>
                  </span>
                </li>
              ))}
            </ul>
            <FileUploader lessonId={id} maxMb={Math.round(MAX_ATTACHMENT_BYTES / (1024 * 1024))} />
          </Card>
        </>
      )}

      {isQuiz && quiz && (
        <>
          <h2 id="questions" className="mt-10 mb-3 scroll-mt-24 font-serif text-2xl font-bold">Questions ({quiz.questions.length})</h2>
          {quiz._count.attempts > 0 && (
            <p className="mb-3 rounded-lg bg-paper-2 px-3 py-2 text-sm text-ink-2">
              Students have already taken this quiz. Scores they already received stay as they are, even if you change the questions.
            </p>
          )}
          <Card className="p-0">
            <ol className="divide-y divide-line">
              {quiz.questions.length === 0 && <li className="px-4 py-3 text-sm text-ink-2">No questions yet.</li>}
              {quiz.questions.map((q, i) => (
                <li key={q.id} className="flex flex-wrap items-center gap-2 px-4 py-3">
                  <span className="font-mono text-sm text-brick">{String(i + 1).padStart(2, "0")}</span>
                  <Link href={`/manage/lessons/${id}/questions/${q.id}`} className="min-w-0 flex-1 hover:text-brick">
                    <span className="line-clamp-1">{plain(q.text)}</span>
                    <span className="text-sm text-ink-2">
                      {q.choices.length} options · {q.type === "SINGLE" ? "one answer" : "several answers"} · {formatScore(q.points)} pt
                    </span>
                  </Link>
                  <form action={moveQuestion.bind(null, id, q.id, "up")}><button className={arrow} disabled={i === 0} aria-label="Move up">↑</button></form>
                  <form action={moveQuestion.bind(null, id, q.id, "down")}><button className={arrow} disabled={i === quiz.questions.length - 1} aria-label="Move down">↓</button></form>
                  <Link href={`/manage/lessons/${id}/questions/${q.id}`} className="btn-ghost py-1">Edit</Link>
                  <form action={deleteQuestion.bind(null, id, q.id)}>
                    <ConfirmButton message="Delete this question?">Delete</ConfirmButton>
                  </form>
                </li>
              ))}
            </ol>
            <div className="border-t border-line px-4 py-3">
              <Link href={`/manage/lessons/${id}/questions/new`} className="btn-secondary">+ Add a question</Link>
            </div>
          </Card>

          <h2 className="mt-10 mb-3 font-serif text-2xl font-bold">Quiz settings</h2>
          <Card>
            <QuizSettingsForm
              action={updateQuizSettings.bind(null, id)}
              values={{
                timeLimitMinutes: quiz.timeLimitMinutes,
                maxAttempts: quiz.maxAttempts,
                passPercent: quiz.passPercent,
                wrongPenalty: quiz.wrongPenalty,
                shuffleQuestions: quiz.shuffleQuestions,
                shuffleChoices: quiz.shuffleChoices,
                showAnswers: quiz.showAnswers,
              }}
            />
          </Card>
        </>
      )}

      <h2 className="mt-10 mb-3 font-serif text-2xl font-bold">Delete</h2>
      <Card>
        <form action={deleteLesson.bind(null, id)}>
          <ConfirmButton className="btn-ghost border-brick text-brick" message={`Delete “${lesson.title}”${isQuiz ? " with its questions and results" : " and its files"}? This cannot be undone.`}>
            Delete this {isQuiz ? "quiz" : "lesson"}
          </ConfirmButton>
        </form>
      </Card>
    </>
  );
}
