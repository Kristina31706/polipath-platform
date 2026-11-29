import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/permissions";
import { hasRole } from "@/lib/session";

export const metadata: Metadata = { title: "Teach" };

export default async function ManagePage() {
  const user = await requireStaff();
  const isAdmin = hasRole(user, "ADMIN");
  const courses = await db.course.findMany({
    where: isAdmin ? {} : { teachers: { some: { userId: user.id } } },
    orderBy: [{ programme: { name: "asc" } }, { year: "asc" }, { semester: "asc" }, { title: "asc" }],
    include: {
      programme: { select: { name: true } },
      _count: { select: { enrollments: true } },
      sections: { select: { _count: { select: { lessons: true } } } },
    },
  });

  const groups = new Map<string, typeof courses>();
  for (const c of courses) {
    const key = c.programme?.name ?? "No programme";
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Teacher area</p>
          <h1 className="mt-1 font-serif text-4xl font-bold">{isAdmin ? "All courses" : "My courses"}</h1>
        </div>
        <Link href="/manage/courses/new" className="btn-primary">+ New course</Link>
      </div>
      <p className="mt-2 max-w-2xl text-ink-2">
        Open a course to add sections, lessons, files, videos and quizzes. Changes are live as soon as you save; new lessons stay
        hidden until you publish them.
      </p>

      {courses.length === 0 && (
        <Card className="mt-8"><p className="text-ink-2">No courses yet. Create your first one with “New course”.</p></Card>
      )}
      {[...groups.entries()].map(([programme, list]) => (
        <section key={programme} className="mt-8">
          <h2 className="mb-3 font-serif text-xl font-bold">{programme}</h2>
          <Card className="divide-y divide-line p-0">
            {list.map((c) => (
              <Link key={c.id} href={`/manage/courses/${c.id}`} className="flex flex-wrap items-center gap-3 px-5 py-4 hover:bg-paper">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{c.title}</p>
                  <p className="text-sm text-ink-2">
                    {c.year ? `Year ${c.year}` : "No year"}
                    {c.semester ? ` · Semester ${c.semester}` : ""} · {c.sections.reduce((n, s) => n + s._count.lessons, 0)} items · {c._count.enrollments} student{c._count.enrollments === 1 ? "" : "s"}
                  </p>
                </div>
                {c.isDemo && <Badge tone="brick">Demo</Badge>}
                {c.published ? <Badge tone="ok">Published</Badge> : <Badge>Hidden</Badge>}
              </Link>
            ))}
          </Card>
        </section>
      ))}
    </>
  );
}
