import "server-only";
import { db } from "@/lib/db";

/** A course with its ordered sections and lessons. */
export async function getCourseOutline(slug: string) {
  return db.course.findUnique({
    where: { slug },
    include: {
      programme: { include: { university: true } },
      teachers: { include: { user: { select: { name: true } } } },
      forums: { take: 1 },
      sections: {
        orderBy: { position: "asc" },
        include: {
          lessons: {
            where: { published: true },
            orderBy: { position: "asc" },
            select: { id: true, title: true, kind: true, durationMinutes: true, isFreePreview: true },
          },
        },
      },
    },
  });
}

export type CourseOutline = NonNullable<Awaited<ReturnType<typeof getCourseOutline>>>;

/** Lesson ids the user has completed within the given lessons. */
export async function getCompletedIds(userId: string | undefined, lessonIds: string[]) {
  if (!userId || lessonIds.length === 0) return new Set<string>();
  const rows = await db.lessonProgress.findMany({
    where: { userId, lessonId: { in: lessonIds } },
    select: { lessonId: true },
  });
  return new Set(rows.map((r) => r.lessonId));
}

export const allLessons = (c: CourseOutline) => c.sections.flatMap((s) => s.lessons);
