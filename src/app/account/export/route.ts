import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Everything the site keeps about the signed-in person, as one file they can download. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Sign in first.", { status: 401 });

  const [account, enrollments, progress, attempts, threads, posts, messages, applications] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: user.id },
      select: {
        name: true, email: true, roles: true, yearOfStudy: true, createdAt: true, emailVerifiedAt: true, termsAcceptedAt: true,
        programme: { select: { name: true } },
      },
    }),
    db.enrollment.findMany({ where: { userId: user.id }, select: { createdAt: true, course: { select: { title: true } } } }),
    db.lessonProgress.findMany({
      where: { userId: user.id },
      select: { completedAt: true, lesson: { select: { title: true, section: { select: { course: { select: { title: true } } } } } } },
    }),
    db.quizAttempt.findMany({
      where: { userId: user.id },
      select: { startedAt: true, submittedAt: true, score: true, maxScore: true, passed: true, quiz: { select: { lesson: { select: { title: true } } } } },
    }),
    db.thread.findMany({ where: { authorId: user.id }, select: { title: true, createdAt: true, forum: { select: { title: true } } } }),
    db.post.findMany({ where: { authorId: user.id }, select: { body: true, createdAt: true, editedAt: true, thread: { select: { title: true } } } }),
    db.contactMessage.findMany({ where: { userId: user.id }, select: { subject: true, body: true, createdAt: true } }),
    db.teacherApplication.findMany({
      where: { userId: user.id },
      select: { subjects: true, background: true, motivation: true, status: true, createdAt: true },
    }),
  ]);

  const data = {
    exportedAt: new Date(),
    account: { ...account, programme: account.programme?.name ?? null },
    courses: enrollments.map((e) => ({ course: e.course.title, enrolledAt: e.createdAt })),
    completedLessons: progress.map((p) => ({ course: p.lesson.section.course.title, lesson: p.lesson.title, completedAt: p.completedAt })),
    quizAttempts: attempts.map(({ quiz, ...a }) => ({ quiz: quiz.lesson.title, ...a })),
    forumThreads: threads.map((t) => ({ forum: t.forum.title, title: t.title, createdAt: t.createdAt })),
    forumPosts: posts.map((p) => ({ thread: p.thread.title, body: p.body, createdAt: p.createdAt, editedAt: p.editedAt })),
    contactMessages: messages,
    teachingApplications: applications,
  };
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="polipath-my-data.json"',
      "Cache-Control": "no-store",
    },
  });
}
