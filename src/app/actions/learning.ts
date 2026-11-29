"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export async function enroll(courseSlug: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/courses/${courseSlug}`);
  const course = await db.course.findUnique({ where: { slug: courseSlug }, select: { id: true } });
  if (!course) return;
  await db.enrollment.upsert({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
    create: { userId: user.id, courseId: course.id },
    update: {},
  });
  revalidatePath(`/courses/${courseSlug}`);
}

export async function setLessonComplete(lessonId: string, done: boolean) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const lesson = await db.lesson.findUnique({
    where: { id: lessonId },
    select: { kind: true, section: { select: { course: { select: { id: true, slug: true } } } } },
  });
  // A quiz is completed by passing it, not by ticking a box.
  if (!lesson || lesson.kind === "QUIZ") return;
  const courseId = lesson.section.course.id;
  if (done) {
    await db.$transaction([
      db.lessonProgress.upsert({
        where: { userId_lessonId: { userId: user.id, lessonId } },
        create: { userId: user.id, lessonId },
        update: {},
      }),
      // Completing a lesson also enrols the student in its course.
      db.enrollment.upsert({
        where: { userId_courseId: { userId: user.id, courseId } },
        create: { userId: user.id, courseId },
        update: {},
      }),
    ]);
  } else {
    await db.lessonProgress.deleteMany({ where: { userId: user.id, lessonId } });
  }
  revalidatePath(`/courses/${lesson.section.course.slug}`, "layout");
}
