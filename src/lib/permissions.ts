import "server-only";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser, hasRole, type CurrentUser } from "@/lib/session";

/** Admins manage every course; teachers manage the courses they are assigned to. */
export async function canManageCourse(user: CurrentUser | null, courseId: string) {
  if (!user) return false;
  if (hasRole(user, "ADMIN")) return true;
  if (!hasRole(user, "TEACHER")) return false;
  const row = await db.courseTeacher.findUnique({ where: { courseId_userId: { courseId, userId: user.id } } });
  return !!row;
}

/** For pages and actions in the teacher area. Returns the signed-in teacher or admin. */
export async function requireStaff() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/manage");
  if (!hasRole(user, "TEACHER", "ADMIN")) notFound();
  return user;
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (!hasRole(user, "ADMIN")) notFound();
  return user;
}

export async function requireCourseManager(courseId: string) {
  const user = await requireStaff();
  if (!(await canManageCourse(user, courseId))) notFound();
  return user;
}

export async function requireLessonManager(lessonId: string) {
  const lesson = await db.lesson.findUnique({
    where: { id: lessonId },
    select: { id: true, kind: true, section: { select: { courseId: true, course: { select: { slug: true } } } } },
  });
  if (!lesson) notFound();
  const user = await requireCourseManager(lesson.section.courseId);
  return { user, lesson, courseId: lesson.section.courseId, courseSlug: lesson.section.course.slug };
}
