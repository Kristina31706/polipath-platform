import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { enroll } from "@/app/actions/learning";
import { allLessons, getCompletedIds, getCourseOutline } from "@/lib/courses";
import { db } from "@/lib/db";
import { canManageCourse } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { Markdown } from "@/components/markdown";
import { Badge, Card, DemoNotice, PageHeader, ProgressBar } from "@/components/ui";

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const c = await getCourseOutline((await params).slug);
  return { title: c?.title ?? "Course" };
}

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const { slug } = await params;
  const [course, user] = await Promise.all([getCourseOutline(slug), getCurrentUser()]);
  if (!course) notFound();
  const manager = await canManageCourse(user, course.id);
  if (!course.published && !manager) notFound();

  const lessons = allLessons(course);
  const completed = await getCompletedIds(user?.id, lessons.map((l) => l.id));
  const enrolled = user
    ? !!(await db.enrollment.findUnique({ where: { userId_courseId: { userId: user.id, courseId: course.id } } }))
    : false;
  const next = lessons.find((l) => !completed.has(l.id)) ?? lessons[0];
  const forum = course.forums[0];

  const eyebrow = [course.programme?.name, course.year && `Year ${course.year}`, course.semester && `Semester ${course.semester}`]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <PageHeader eyebrow={eyebrow} title={course.title}>
        {course.summary}
      </PageHeader>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          {manager && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-sky-2 px-3 py-2 text-sm">
              <span>{course.published ? "You can edit this course." : "Hidden from students (not published)."}</span>
              <Link href={`/manage/courses/${course.id}`} className="font-semibold underline underline-offset-2">Edit course</Link>
            </div>
          )}
          {course.isDemo && <DemoNotice />}
          {course.description.trim() && course.description !== course.summary && <Card><Markdown>{course.description}</Markdown></Card>}
          {course.sections.length === 0 && <Card><p className="text-ink-2">Lessons will appear here soon.</p></Card>}
          {course.sections.map((section, i) => (
            <section key={section.id}>
              <h2 className="mb-3 flex items-baseline gap-3 font-serif text-xl font-bold">
                <span className="font-mono text-sm font-normal text-brick">{String(i + 1).padStart(2, "0")}</span>
                {section.title}
              </h2>
              <ol className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
                {section.lessons.map((l) => {
                  const done = completed.has(l.id);
                  return (
                    <li key={l.id}>
                      <Link href={`/courses/${slug}/lessons/${l.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-paper">
                        <span
                          aria-label={done ? "Completed" : "Not completed"}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] ${done ? "border-ok bg-ok text-white" : "border-line"}`}
                        >
                          {done ? "✓" : ""}
                        </span>
                        <span className="flex-1">{l.title}</span>
                        {l.kind === "QUIZ" && <Badge tone="brick">Quiz</Badge>}
                        {l.isFreePreview && <Badge tone="sky">Free preview</Badge>}
                        {l.durationMinutes && <span className="text-xs text-ink-2">{l.durationMinutes} min</span>}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>

        <aside className="space-y-4">
          <Card>
            {user && enrolled ? (
              <>
                <p className="eyebrow mb-2">Your progress</p>
                <ProgressBar value={lessons.length ? (completed.size / lessons.length) * 100 : 0} />
                {next && (
                  <Link href={`/courses/${slug}/lessons/${next.id}`} className="btn-primary mt-4 w-full">
                    {completed.size === 0 ? "Start course" : "Continue"}
                  </Link>
                )}
              </>
            ) : user ? (
              <form action={enroll.bind(null, slug)}>
                <p className="text-sm text-ink-2">Add this course to your dashboard to track progress.</p>
                <button className="btn-primary mt-3 w-full">Join course</button>
              </form>
            ) : (
              <>
                <p className="text-sm text-ink-2">Sign in to follow this course and save your progress. Lessons marked free preview are open to everyone.</p>
                <Link href={`/signup?next=/courses/${slug}`} className="btn-primary mt-3 w-full">Join free</Link>
              </>
            )}
            <p className="mt-4 text-sm text-ink-2">
              {lessons.length} lessons
              {course.credits ? ` · ${course.credits} ECTS` : ""}
            </p>
          </Card>
          {course.teachers.length > 0 && (
            <Card>
              <p className="eyebrow mb-2">Taught by</p>
              <ul className="space-y-1">
                {course.teachers.map((t) => (
                  <li key={t.userId} className="font-medium">{t.user.name}</li>
                ))}
              </ul>
            </Card>
          )}
          {forum && (
            <Card>
              <p className="eyebrow mb-1">Course forum</p>
              <p className="text-sm text-ink-2">Stuck on something? Ask your classmates and teacher.</p>
              <Link href={`/forums/${forum.slug}`} className="btn-ghost mt-3">Open Q&amp;A →</Link>
            </Card>
          )}
          {course.programme && (
            <Link href={`/programmes/${course.programme.slug}?year=${course.year ?? 1}`} className="block text-sm text-ink-2 hover:text-ink">
              ← All {course.programme.name} courses
            </Link>
          )}
        </aside>
      </div>
    </>
  );
}
