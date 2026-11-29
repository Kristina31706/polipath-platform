import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { Card, PageHeader } from "@/components/ui";
import { timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "Forums" };

const forumInclude = {
  _count: { select: { threads: true } },
  threads: { orderBy: { lastActivityAt: "desc" as const }, take: 1, select: { title: true, id: true, lastActivityAt: true } },
};

export default async function ForumsPage() {
  const user = await getCurrentUser();
  const [general, programmeForums, myCourseForums] = await Promise.all([
    db.forum.findMany({ where: { scope: "GENERAL" }, orderBy: { position: "asc" }, include: forumInclude }),
    db.forum.findMany({
      where: { scope: "PROGRAMME", programme: { published: true } },
      orderBy: { title: "asc" },
      include: { ...forumInclude, programme: { select: { university: { select: { shortName: true } } } } },
    }),
    user
      ? db.forum.findMany({
          where: { scope: "COURSE", course: { enrollments: { some: { userId: user.id } } } },
          orderBy: { title: "asc" },
          include: forumInclude,
        })
      : [],
  ]);

  return (
    <>
      <PageHeader eyebrow="Community" title="Forums">
        Ask questions, share notes and meet other students. Every course and every programme has its own space.
      </PageHeader>
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
        <ForumGroup title="General" forums={general} />
        {myCourseForums.length > 0 && <ForumGroup title="My courses" forums={myCourseForums} />}
        <ForumGroup
          title="Programmes"
          forums={programmeForums.map((f) => ({ ...f, tag: f.programme?.university.shortName }))}
        />
      </div>
    </>
  );
}

type ForumRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  tag?: string;
  _count: { threads: number };
  threads: { id: string; title: string; lastActivityAt: Date }[];
};

function ForumGroup({ title, forums }: { title: string; forums: ForumRow[] }) {
  return (
    <section>
      <h2 className="mb-3 font-serif text-2xl font-bold">{title}</h2>
      <Card className="divide-y divide-line p-0">
        {forums.map((f) => (
          <Link key={f.id} href={`/forums/${f.slug}`} className="flex flex-col gap-1 px-5 py-4 hover:bg-paper sm:flex-row sm:items-center sm:gap-6">
            <div className="flex-1">
              <p className="font-semibold">
                {f.title}
                {f.tag && <span className="ml-2 text-xs font-normal text-ink-2">{f.tag}</span>}
              </p>
              <p className="text-sm text-ink-2">{f.description}</p>
            </div>
            <div className="text-sm text-ink-2 sm:w-64 sm:text-right">
              <p>{f._count.threads} thread{f._count.threads === 1 ? "" : "s"}</p>
              {f.threads[0] && <p className="truncate">Latest: {f.threads[0].title} · {timeAgo(f.threads[0].lastActivityAt)}</p>}
            </div>
          </Link>
        ))}
      </Card>
    </section>
  );
}
