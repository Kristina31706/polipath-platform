"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { canManageCourse } from "@/lib/permissions";
import { finalizeAttempt, finalizeExpiredAttempts, isPastDeadline, SUBMIT_GRACE_SECONDS } from "@/lib/quiz";
import { seededShuffle } from "@/lib/quiz-grading";
import { getCurrentUser, requireUser } from "@/lib/session";

/** Starts a new attempt, or returns to the one already in progress. */
export async function startAttempt(lessonId: string) {
  const lesson = await db.lesson.findUnique({
    where: { id: lessonId },
    select: {
      published: true,
      section: { select: { courseId: true, course: { select: { slug: true, published: true } } } },
      quiz: { include: { questions: { orderBy: { position: "asc" }, select: { id: true } } } },
    },
  });
  if (!lesson?.quiz) return;
  const lessonUrl = `/courses/${lesson.section.course.slug}/lessons/${lessonId}`;
  const user = await requireUser(lessonUrl);
  const quiz = lesson.quiz;

  const visible = lesson.published && lesson.section.course.published;
  if (!visible && !(await canManageCourse(user, lesson.section.courseId))) return;
  if (quiz.questions.length === 0) redirect(lessonUrl);

  await finalizeExpiredAttempts(quiz.id, user.id);
  const open = await db.quizAttempt.findFirst({ where: { quizId: quiz.id, userId: user.id, submittedAt: null } });
  if (open) redirect(`/attempts/${open.id}`);

  if (quiz.maxAttempts) {
    const used = await db.quizAttempt.count({ where: { quizId: quiz.id, userId: user.id } });
    if (used >= quiz.maxAttempts) redirect(lessonUrl);
  }

  const startedAt = new Date();
  const ids = quiz.questions.map((q) => q.id);
  const attempt = await db.quizAttempt.create({
    data: {
      quizId: quiz.id,
      userId: user.id,
      startedAt,
      deadlineAt: quiz.timeLimitMinutes ? new Date(startedAt.getTime() + quiz.timeLimitMinutes * 60_000) : null,
      questionIds: quiz.shuffleQuestions ? seededShuffle(ids, `${user.id}:${startedAt.getTime()}`) : ids,
    },
  });
  redirect(`/attempts/${attempt.id}`);
}

/** Keeps only choice ids that belong to the question, and at most one for single-choice questions. */
async function validChoices(attempt: { questionIds: string[]; quizId: string }, questionId: string, choiceIds: string[]) {
  if (!attempt.questionIds.includes(questionId)) return null;
  const question = await db.question.findFirst({
    where: { id: questionId, quizId: attempt.quizId },
    select: { type: true, choices: { select: { id: true } } },
  });
  if (!question) return null;
  const allowed = new Set(question.choices.map((c) => c.id));
  const picked = [...new Set(choiceIds)].filter((id) => allowed.has(id));
  return question.type === "SINGLE" ? picked.slice(0, 1) : picked;
}

async function storeAnswer(attemptId: string, questionId: string, choiceIds: string[]) {
  await db.attemptAnswer.upsert({
    where: { attemptId_questionId: { attemptId, questionId } },
    create: { attemptId, questionId, choiceIds },
    update: { choiceIds },
  });
}

/** Saves one answer while the student is working (called on every change). */
export async function saveAnswer(attemptId: string, questionId: string, choiceIds: string[]) {
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, reason: "signed-out" as const };
  const attempt = await db.quizAttempt.findFirst({ where: { id: attemptId, userId: user.id } });
  if (!attempt || attempt.submittedAt) return { ok: false as const, reason: "closed" as const };
  if (isPastDeadline(attempt.deadlineAt, SUBMIT_GRACE_SECONDS)) return { ok: false as const, reason: "closed" as const };
  if (!Array.isArray(choiceIds) || choiceIds.some((c) => typeof c !== "string")) return { ok: false as const, reason: "invalid" as const };
  const picked = await validChoices(attempt, questionId, choiceIds);
  if (!picked) return { ok: false as const, reason: "invalid" as const };
  await storeAnswer(attempt.id, questionId, picked);
  return { ok: true as const };
}

/** Submits the attempt. Answers in the form are saved first if time has not run out. */
export async function submitAttempt(attemptId: string, formData: FormData) {
  const user = await requireUser(`/attempts/${attemptId}`);
  const attempt = await db.quizAttempt.findFirst({ where: { id: attemptId, userId: user.id } });
  if (!attempt) return;
  if (!attempt.submittedAt) {
    if (!isPastDeadline(attempt.deadlineAt, SUBMIT_GRACE_SECONDS)) {
      for (const questionId of attempt.questionIds) {
        // The form lists every question it shows, so an unticked question is saved as blank.
        if (!formData.has(`shown_${questionId}`)) continue;
        const raw = formData.getAll(`q_${questionId}`).filter((v): v is string => typeof v === "string");
        const picked = await validChoices(attempt, questionId, raw);
        if (picked) await storeAnswer(attempt.id, questionId, picked);
      }
    }
    await finalizeAttempt(attempt.id);
  }
  redirect(`/attempts/${attemptId}`);
}
