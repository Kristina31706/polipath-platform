import Link from "next/link";
import { db } from "@/lib/db";
import { Card } from "@/components/ui";

export default async function Home() {
  const [universities, prep] = await Promise.all([
    db.university.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { programmes: { where: { published: true } } } } },
    }),
    db.course.findMany({ where: { kind: "ENTRANCE_PREP", published: true }, orderBy: { title: "asc" } }),
  ]);

  return (
    <>
      <section className="grid-paper border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <p className="eyebrow mb-4">Polimi · PoliTo · in English</p>
          <h1 className="max-w-3xl font-serif text-4xl font-bold leading-[1.05] sm:text-6xl">
            Your whole degree, <em className="font-normal text-brick">one place.</em>
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-ink-2">
            Prepare for the entrance exam, then follow every course of your English-taught bachelor, year by year, with lessons,
            materials and a community of students who have been there.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/programmes" className="btn-primary">Find your programme</Link>
            <Link href="/prep" className="btn-secondary">Entrance exam prep →</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            ["01", "Get in", "ARCHED, TIL-A and the other admission tests, with lessons and practice in English."],
            ["02", "Study", "Each programme split into year 1, 2 and 3, every course with its lessons, files and progress tracking."],
            ["03", "Belong", "Forums for each course, each programme and life in Milan and Turin."],
          ].map(([n, title, text]) => (
            <Card key={n}>
              <p className="font-mono text-sm text-brick">{n}</p>
              <h2 className="mt-2 font-serif text-2xl font-bold">{title}</h2>
              <p className="mt-2 text-ink-2">{text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-6">
        <h2 className="font-serif text-3xl font-bold">Universities</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {universities.map((u) => (
            <Link key={u.id} href={`/programmes?university=${u.slug}`} className="group">
              <Card className="h-full transition group-hover:border-ink-2">
                <p className="eyebrow">{u.city}</p>
                <h3 className="mt-1 font-serif text-2xl font-bold">{u.name}</h3>
                <p className="mt-2 text-ink-2">
                  {u._count.programmes} programme{u._count.programmes === 1 ? "" : "s"} on PoliPath →
                </p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {prep.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-10">
          <h2 className="font-serif text-3xl font-bold">Entrance exam preparation</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {prep.map((c) => (
              <Link key={c.id} href={`/courses/${c.slug}`} className="group">
                <Card className="h-full transition group-hover:border-ink-2">
                  <h3 className="font-serif text-2xl font-bold">{c.title}</h3>
                  <p className="mt-2 text-ink-2">{c.summary}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
