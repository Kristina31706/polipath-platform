import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { Badge, Card, PageHeader, ProgressBar } from "@/components/ui";
import { VerifyEmailNotice } from "@/components/site-forms";
import { mailConfigured } from "@/lib/mail";

export const metadata: Metadata = { title: "My courses" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser("/dashboard");
  const passwordChanged = (await searchParams).password === "changed";
  const [enrollments, programme] = await Promise.all([
    db.enrollment.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      include: {
        course: {
          include: {
            sections: { include: { lessons: { where: { published: true }, select: { id: true } } } },
          },
        },
      },
    }),
    user.programmeId
      ? db.programme.findUnique({ where: { id: user.programmeId }, include: { university: true, forums: { take: 1 } } })
      : null,
  ]);

  const lessonIds = enrollments.flatMap((e) => e.course.sections.flatMap((s) => s.lessons.map((l) => l.id)));
  const done = new Set(
    (await db.lessonProgress.findMany({ where: { userId: user.id, lessonId: { in: lessonIds } }, select: { lessonId: true } })).map(
      (r) => r.lessonId,
    ),
  );


  return (
    <>
      <PageHeader eyebrow="Dashboard" title={`Ciao, ${user.name.split(" ")[0]}`}>
        {programme ? (
          <span className="flex flex-wrap items-center gap-2">
            {programme.name}, {programme.university.shortName}
            {user.yearOfStudy && <Badge tone="sky">Year {user.yearOfStudy}</Badge>}
            <Link href="/onboarding" className="text-sm underline underline-offset-2">Change</Link>
          </span>
        ) : (
          <Link href="/onboarding" className="underline underline-offset-2">Choose your programme</Link>
        )}
      </PageHeader>
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
        {passwordChanged && <p role="status" className="rounded-xl bg-ok/10 px-4 py-3 text-sm">Your new password is saved and you are signed in.</p>}
        {!user.emailVerifiedAt && mailConfigured() && <VerifyEmailNotice email={user.email} />}
        {enrollments.length === 0 && (
          <Card>
            <p className="text-ink-2">You are not following any course yet.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/programmes" className="btn-primary">Browse programmes</Link>
            </div>
          </Card>
        )}
        {[["My courses", enrollments] as const].map(([title, list]) =>
          list.length ? (
            <section key={title}>
              <h2 className="mb-4 font-serif text-2xl font-bold">{title}</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map(({ course }) => {
                  const ids = course.sections.flatMap((s) => s.lessons.map((l) => l.id));
                  const n = ids.filter((id) => done.has(id)).length;
                  return (
                    <Link key={course.id} href={`/courses/${course.slug}`} className="group">
                      <Card className="flex h-full flex-col transition group-hover:border-ink-2">
                        {course.year && <p className="eyebrow">Year {course.year}{course.semester ? ` · Semester ${course.semester}` : ""}</p>}
                        <h3 className="mt-1 mb-4 font-serif text-lg font-bold leading-snug">{course.title}</h3>
                        <div className="mt-auto">
                          <ProgressBar value={ids.length ? (n / ids.length) * 100 : 0} label={`${course.title} progress`} />
                        </div>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : null,
        )}
        {programme?.forums[0] && (
          <Card className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">Community</p>
              <p className="font-serif text-xl font-bold">{programme.forums[0].title}</p>
            </div>
            <Link href={`/forums/${programme.forums[0].slug}`} className="btn-ghost">Open forum →</Link>
          </Card>
        )}
      </div>
    </>
  );
}
