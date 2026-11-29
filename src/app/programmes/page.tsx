import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { Badge, Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Programmes" };

export default async function ProgrammesPage({ searchParams }: PageProps<"/programmes">) {
  const { university } = await searchParams;
  const filter = typeof university === "string" ? university : undefined;

  const universities = await db.university.findMany({
    where: filter ? { slug: filter } : undefined,
    orderBy: { name: "asc" },
    include: {
      programmes: {
        where: { published: true },
        orderBy: { name: "asc" },
        include: { _count: { select: { courses: { where: { published: true } } } } },
      },
    },
  });
  const all = await db.university.findMany({ orderBy: { name: "asc" }, select: { slug: true, shortName: true } });

  return (
    <>
      <PageHeader eyebrow="Catalogue" title="Bachelor programmes">
        Pick your degree to see its courses for year 1, 2 and 3. These are the Politecnico di Torino bachelors that the
        official catalogue lists with English as a teaching language.
      </PageHeader>
      <div className="mx-auto max-w-6xl px-4 py-8">
        {all.length > 1 && <div className="mb-8 flex flex-wrap gap-2">
          <FilterLink href="/programmes" active={!filter}>All</FilterLink>
          {all.map((u) => (
            <FilterLink key={u.slug} href={`/programmes?university=${u.slug}`} active={filter === u.slug}>
              {u.shortName}
            </FilterLink>
          ))}
        </div>}
        {universities.map((u) => (
          <section key={u.id} className="mb-12">
            <h2 className="font-serif text-2xl font-bold">
              {u.name} <span className="text-base font-normal text-ink-2">· {u.city}</span>
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {u.programmes.map((p) => (
                <Link key={p.id} href={`/programmes/${p.slug}`} className="group">
                  <Card className="flex h-full flex-col transition group-hover:border-ink-2">
                    <div className="flex flex-wrap gap-2">
                      {p.language === "ENGLISH" ? <Badge tone="sky">English</Badge> : <Badge>Italian and English</Badge>}
                      {p.admissionTest && <Badge tone="brick">{p.admissionTest}</Badge>}
                    </div>
                    <h3 className="mt-3 font-serif text-xl font-bold leading-snug">{p.name}</h3>
                    {p.campus && <p className="mt-1 text-sm text-ink-2">{p.campus}</p>}
                    <p className="mt-auto pt-4 text-sm text-ink-2">
                      {p._count.courses > 0 ? `${p._count.courses} courses` : "Courses coming soon"}
                    </p>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

function FilterLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-4 py-1.5 text-sm font-medium ${active ? "border-ink bg-ink text-paper" : "border-line bg-card hover:border-ink-2"}`}
    >
      {children}
    </Link>
  );
}
