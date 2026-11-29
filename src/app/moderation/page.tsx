import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveReport } from "@/app/actions/admin";
import { Markdown } from "@/components/markdown";
import { Card } from "@/components/ui";
import { db } from "@/lib/db";
import { timeAgo } from "@/lib/format";
import { canModerate, requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Reports" };

export default async function ModerationPage() {
  const user = await requireUser("/moderation");
  if (!canModerate(user)) notFound();
  const reports = await db.report.findMany({
    where: { resolvedAt: null },
    orderBy: { createdAt: "asc" },
    take: 100,
    include: {
      reporter: { select: { name: true } },
      post: { include: { author: { select: { name: true } }, thread: { select: { id: true, title: true } } } },
    },
  });
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <p className="eyebrow">Moderation</p>
      <h1 className="mt-1 font-serif text-4xl font-bold">Reported posts</h1>
      <div className="mt-6 space-y-4">
        {reports.length === 0 && <Card><p className="text-ink-2">Nothing to review. 🎉</p></Card>}
        {reports.map((r) => (
          <Card key={r.id}>
            <p className="text-sm text-ink-2">
              {r.reporter?.name ?? "A deleted user"} reported a post by {r.post.author?.name ?? "a deleted user"} in{" "}
              <Link href={`/threads/${r.post.thread.id}`} className="underline underline-offset-2">{r.post.thread.title}</Link> · {timeAgo(r.createdAt)}
            </p>
            <p className="mt-2"><strong>Reason:</strong> {r.reason}</p>
            <div className="mt-3 rounded-xl border border-line bg-white p-3 text-sm"><Markdown>{r.post.body}</Markdown></div>
            <div className="mt-3 flex flex-wrap gap-2">
              <form action={resolveReport.bind(null, r.id, true)}><button className="btn-primary">Hide the post</button></form>
              <form action={resolveReport.bind(null, r.id, false)}><button className="btn-ghost">Keep the post</button></form>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
