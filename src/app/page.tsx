import Link from "next/link";
import { db } from "@/lib/db";
import { Badge, Card } from "@/components/ui";

export default async function Home() {
  const programmes = await db.programme.findMany({
    where: { published: true },
    orderBy: { name: "asc" },
    include: { _count: { select: { courses: { where: { published: true } } } } },
  });

  return (
    <>
      <section className="grid-paper border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <p className="eyebrow mb-4">Politecnico di Torino · in English</p>
          <h1 className="max-w-3xl font-serif text-4xl font-bold leading-[1.05] sm:text-6xl">
            Your whole degree, <em className="font-normal text-brick">one place.</em>
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-ink-2">
            Follow every course of your bachelor at PoliTo, year by year: lessons, materials, quizzes, and a community of
            students who have been there.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/programmes" className="btn-primary">Find your programme</Link>
            <Link href="/signup" className="btn-secondary">Create a free account →</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            ["01", "Study", "Each programme split into year 1, 2 and 3. Every course has its lessons, files and videos in order."],
            ["02", "Practise", "Quizzes with instant scores and explanations, timed mock tests and progress tracking."],
            ["03", "Belong", "Forums for each course and programme, plus housing, documents and life in Turin."],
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
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-serif text-3xl font-bold">Programmes</h2>
          <Link href="/programmes" className="text-sm font-medium hover:text-brick">See all →</Link>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {programmes.map((p) => (
            <Link key={p.id} href={`/programmes/${p.slug}`} className="group">
              <Card className="flex h-full flex-col transition group-hover:border-ink-2">
                <div>{p.language === "ENGLISH" ? <Badge tone="sky">English</Badge> : <Badge>Italian and English</Badge>}</div>
                <h3 className="mt-3 font-serif text-xl font-bold leading-snug">{p.name}</h3>
                <p className="mt-auto pt-4 text-sm text-ink-2">
                  {p._count.courses > 0 ? `${p._count.courses} course${p._count.courses === 1 ? "" : "s"}` : "Courses coming soon"}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <Card className="flex flex-wrap items-center justify-between gap-4 bg-sky-2">
          <div>
            <p className="eyebrow">Not a student yet?</p>
            <p className="mt-1 font-serif text-2xl font-bold">We also prepare you for the entrance exam.</p>
          </div>
          <Link href="/entrance-exams" className="btn-primary">Learn more</Link>
        </Card>
      </section>
    </>
  );
}
