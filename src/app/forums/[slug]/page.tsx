import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { timeAgo } from "@/lib/format";
import { Badge, Card, PageHeader } from "@/components/ui";

async function getForum(slug: string) {
  return db.forum.findUnique({
    where: { slug },
    include: {
      course: { select: { slug: true, title: true } },
      programme: { select: { slug: true, name: true } },
      threads: {
        orderBy: [{ pinned: "desc" }, { lastActivityAt: "desc" }],
        take: 50,
        include: {
          author: { select: { name: true } },
          _count: { select: { posts: { where: { hidden: false } } } },
        },
      },
    },
  });
}

export async function generateMetadata({ params }: PageProps<"/forums/[slug]">): Promise<Metadata> {
  const f = await getForum((await params).slug);
  return { title: f?.title ?? "Forum" };
}

export default async function ForumPage({ params }: PageProps<"/forums/[slug]">) {
  const { slug } = await params;
  const forum = await getForum(slug);
  if (!forum) notFound();

  const parent = forum.course
    ? { href: `/courses/${forum.course.slug}`, label: forum.course.title }
    : forum.programme
      ? { href: `/programmes/${forum.programme.slug}`, label: forum.programme.name }
      : null;

  return (
    <>
      <PageHeader eyebrow={forum.scope === "GENERAL" ? "Forum" : forum.scope === "COURSE" ? "Course forum" : "Programme forum"} title={forum.title}>
        {forum.description}
        {parent && (
          <p className="mt-2 text-sm">
            <Link href={parent.href} className="underline underline-offset-2">Go to {parent.label}</Link>
          </p>
        )}
      </PageHeader>
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-4 flex items-center justify-between">
          <Link href="/forums" className="text-sm text-ink-2 hover:text-ink">← All forums</Link>
          <Link href={`/forums/${slug}/new`} className="btn-primary">New thread</Link>
        </div>
        {forum.threads.length === 0 ? (
          <Card><p className="text-ink-2">No threads yet. Start the first one!</p></Card>
        ) : (
          <Card className="divide-y divide-line p-0">
            {forum.threads.map((t) => {
              const replies = Math.max(t._count.posts - 1, 0);
              return (
                <Link key={t.id} href={`/threads/${t.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-paper">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {t.pinned && <Badge tone="sky">Pinned</Badge>}
                      {t.acceptedPostId && <Badge tone="ok">Answered</Badge>}
                      {t.locked && <Badge>Locked</Badge>}
                      <span>{t.title}</span>
                    </p>
                    <p className="text-sm text-ink-2">
                      {t.author.name} · {timeAgo(t.lastActivityAt)}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm text-ink-2">{replies} {replies === 1 ? "reply" : "replies"}</p>
                </Link>
              );
            })}
          </Card>
        )}
      </div>
    </>
  );
}
