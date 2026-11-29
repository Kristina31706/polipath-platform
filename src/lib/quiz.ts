import "server-only";
import { db } from "@/lib/db";
import { gradeAttempt } from "@/lib/quiz-grading";

/** Extra seconds after the deadline in which a submission is still accepted (network delay). */
export const SUBMIT_GRACE_SECONDS = 15;

export function isPastDeadline(deadlineAt: Date | null, graceSeconds = 0, now = new Date()) {
  return !!deadlineAt && now.getTime() > deadlineAt.getTime() + graceSeconds * 1000;
}

/**
 * Grades an attempt from the answers saved in the database and closes it.
 * Does nothing if the attempt is already submitted. Passing the quiz marks
 * its lesson as complete.
 */
export async function finalizeAttempt(attemptId: string) {
  const attempt = await db.quizAttempt.findUnique({
    where: { id: attemptId },
    include: {
      answers: true,
      quiz: {
        include: {
          lesson: { select: { id: true, section: { select: { courseId: true } } } },
          questions: { include: { choices: { select: { id: true, isCorrect: true } } } },
        },
      },
    },
  });
  if (!attempt || attempt.submittedAt) return;

  // Grade only the questions this attempt was given (and that still exist).
  const inAttempt = new Set(attempt.questionIds);
  const questions = attempt.quiz.questions
    .filter((q) => inAttempt.has(q.id))
    .map((q) => ({ id: q.id, points: q.points, correctChoiceIds: q.choices.filter((c) => c.isCorrect).map((c) => c.id) }));
  const answers = new Map(attempt.answers.map((a) => [a.questionId, a.choiceIds]));
  const grade = gradeAttempt(questions, answers, {
    wrongPenalty: attempt.quiz.wrongPenalty,
    passPercent: attempt.quiz.passPercent,
  });

  const now = new Date();
  const submittedAt = attempt.deadlineAt && now > attempt.deadlineAt ? attempt.deadlineAt : now;
  const closed = await db.quizAttempt.updateMany({
    where: { id: attempt.id, submittedAt: null },
    data: { submittedAt, score: grade.score, maxScore: grade.maxScore, passed: grade.passed },
  });
  if (closed.count === 0 || !grade.passed) return;

  const lessonId = attempt.quiz.lesson.id;
  const courseId = attempt.quiz.lesson.section.courseId;
  await db.$transaction([
    db.lessonProgress.upsert({
      where: { userId_lessonId: { userId: attempt.userId, lessonId } },
      create: { userId: attempt.userId, lessonId },
      update: {},
    }),
    db.enrollment.upsert({
      where: { userId_courseId: { userId: attempt.userId, courseId } },
      create: { userId: attempt.userId, courseId },
      update: {},
    }),
  ]);
}

/** Closes any of the user's attempts on this quiz whose time has run out. */
export async function finalizeExpiredAttempts(quizId: string, userId: string) {
  const expired = await db.quizAttempt.findMany({
    where: { quizId, userId, submittedAt: null, deadlineAt: { lt: new Date(Date.now() - SUBMIT_GRACE_SECONDS * 1000) } },
    select: { id: true },
  });
  for (const a of expired) await finalizeAttempt(a.id);
}

export const formatScore = (n: number | null) => (n === null ? "–" : Number.isInteger(n) ? String(n) : n.toFixed(2));
