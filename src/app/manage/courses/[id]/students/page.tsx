import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireCourseManager } from "@/lib/permissions";

export const metadata: Metadata = { title: "Students" };

export default async function CourseStudentsPage({ params }: PageProps<"/manage/courses/[id]/students">) {
  const { id } = await params;
  await requireCourseManager(id);
  const course = await db.course.findUnique({
    where: { id },
    select: {
      title: true,
      sections: { select: { lessons: { where: { published: true }, select: { id: true } } } },
      enrollments: { orderBy: { createdAt: "desc" }, include: { user: { select: { id: true, name: true, email: true } } } },
    },
  });
  if (!course) notFound();
  const lessonIds = course.sections.flatMap((s) => s.lessons.map((l) => l.id));
  const progress = await db.lessonProgress.groupBy({
    by: ["userId"],
    where: { lessonId: { in: lessonIds }, userId: { in: course.enrollments.map((e) => e.userId) } },
    _count: { _all: true },
  });
  const doneBy = new Map(progress.map((p) => [p.userId, p._count._all]));

  return (
    <>
      <Link href={`/manage/courses/${id}`} className="text-sm text-ink-2 hover:text-ink">← {course.title}</Link>
      <h1 className="mt-2 mb-6 font-serif text-3xl font-bold">Students ({course.enrollments.length})</h1>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-paper-2/60 text-ink-2">
            <tr><th className="px-4 py-2 font-medium">Name</th><th className="px-4 py-2 font-medium">Email</th><th className="px-4 py-2 font-medium">Joined</th><th className="px-4 py-2 font-medium">Progress</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {course.enrollments.length === 0 && <tr><td colSpan={4} className="px-4 py-4 text-ink-2">No students have joined yet.</td></tr>}
            {course.enrollments.map((e) => {
              const done = doneBy.get(e.userId) ?? 0;
              return (
                <tr key={e.userId}>
                  <td className="px-4 py-2 font-medium">{e.user.name}</td>
                  <td className="px-4 py-2 text-ink-2">{e.user.email}</td>
                  <td className="px-4 py-2 text-ink-2">{formatDate(e.createdAt)}</td>
                  <td className="px-4 py-2">{done} of {lessonIds.length} ({lessonIds.length ? Math.round((done / lessonIds.length) * 100) : 0}%)</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </>
  );
}
