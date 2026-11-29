import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Badge, Card, PageHeader } from "@/components/ui";

async function getProgramme(slug: string) {
  return db.programme.findUnique({
    where: { slug },
    include: {
      university: true,
      courses: {
        where: { published: true },
        orderBy: [{ year: "asc" }, { semester: "asc" }, { title: "asc" }],
        include: { _count: { select: { sections: true } }, sections: { select: { _count: { select: { lessons: true } } } } },
      },
      forums: { take: 1 },
    },
  });
}

export async function generateMetadata({ params }: PageProps<"/programmes/[slug]">): Promise<Metadata> {
  const p = await getProgramme((await params).slug);
  return { title: p ? `${p.name}, ${p.university.shortName}` : "Programme" };
}

export default async function ProgrammePage({ params, searchParams }: PageProps<"/programmes/[slug]">) {
  const { slug } = await params;
  const { year: yearParam } = await searchParams;
  const programme = await getProgramme(slug);
  if (!programme || !programme.published) notFound();

  const years = Array.from({ length: programme.durationYears }, (_, i) => i + 1);
  const year = Math.min(Math.max(Number(yearParam) || 1, 1), programme.durationYears);
  const courses = programme.courses.filter((c) => c.year === year);
  const forum = programme.forums[0];

  return (
    <>
      <PageHeader eyebrow={`${programme.university.name}${programme.campus ? ` · ${programme.campus}` : ""}`} title={programme.name}>
        <div className="flex flex-wrap items-center gap-2 text-base">
          {programme.language === "ENGLISH" ? <Badge tone="sky">Taught in English</Badge> : <Badge>Taught in Italian and English</Badge>}
          {programme.admissionTest && <Badge tone="brick">Admission test: {programme.admissionTest}</Badge>}
          {programme.officialUrl && (
            <a href={programme.officialUrl} target="_blank" rel="noreferrer" className="text-sm underline underline-offset-2">
              Official page
            </a>
          )}
        </div>
        {programme.description && <p className="mt-3">{programme.description}</p>}
      </PageHeader>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1fr_280px]">
        <div>
          <div role="tablist" aria-label="Year of study" className="mb-6 flex gap-2">
            {years.map((y) => (
              <Link
                key={y}
                role="tab"
                aria-selected={y === year}
                href={`/programmes/${slug}?year=${y}`}
                scroll={false}
                className={`rounded-full px-5 py-2 text-sm font-semibold ${y === year ? "bg-ink text-paper" : "border border-line bg-card hover:border-ink-2"}`}
              >
                Year {y}
              </Link>
            ))}
          </div>

          {courses.length === 0 ? (
            <Card>
              <p className="text-ink-2">No courses for year {year} yet. They will appear here as teachers add them.</p>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {courses.map((c) => {
                const lessons = c.sections.reduce((n, s) => n + s._count.lessons, 0);
                return (
                  <Link key={c.id} href={`/courses/${c.slug}`} className="group">
                    <Card className="flex h-full flex-col transition group-hover:border-ink-2">
                      <div className="flex flex-wrap gap-2">
                        {c.semester && <Badge>Semester {c.semester}</Badge>}
                        {c.credits && <Badge>{c.credits} ECTS</Badge>}
                        {c.isDemo && <Badge tone="brick">Demo</Badge>}
                      </div>
                      <h3 className="mt-3 font-serif text-xl font-bold leading-snug">{c.title}</h3>
                      <p className="mt-1 text-sm text-ink-2">{c.summary}</p>
                      <p className="mt-auto pt-4 text-sm text-ink-2">{lessons} lessons</p>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <aside className="space-y-4">
          {forum && (
            <Card>
              <p className="eyebrow">Community</p>
              <h2 className="mt-1 font-serif text-xl font-bold">{forum.title}</h2>
              <p className="mt-1 text-sm text-ink-2">{forum.description}</p>
              <Link href={`/forums/${forum.slug}`} className="btn-ghost mt-4">Open forum →</Link>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}
