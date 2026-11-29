import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { Badge, Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Entrance exam preparation" };

export default async function PrepPage() {
  const courses = await db.course.findMany({
    where: { kind: "ENTRANCE_PREP", published: true },
    orderBy: { title: "asc" },
    include: { sections: { select: { _count: { select: { lessons: true } } } } },
  });
  return (
    <>
      <PageHeader eyebrow="Before you start" title="Entrance exam preparation">
        Lessons and practice in English for the admission tests of the architecture programmes at Polimi and PoliTo. More tests
        will be added.
      </PageHeader>
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-8 sm:grid-cols-2">
        {courses.map((c) => (
          <Link key={c.id} href={`/courses/${c.slug}`} className="group">
            <Card className="h-full transition group-hover:border-ink-2">
              {c.isDemo && <Badge tone="brick">Demo</Badge>}
              <h2 className="mt-2 font-serif text-2xl font-bold">{c.title}</h2>
              <p className="mt-2 text-ink-2">{c.summary}</p>
              <p className="mt-4 text-sm text-ink-2">
                {c.sections.length} subjects · {c.sections.reduce((n, s) => n + s._count.lessons, 0)} lessons
              </p>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
