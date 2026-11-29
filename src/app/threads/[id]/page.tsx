import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { moderateThread, replyToThread, setPostHidden, toggleAccepted, toggleVote } from "@/app/actions/forums";
import { ReplyForm } from "@/components/forum-forms";
import { Markdown } from "@/components/markdown";
import { Badge, Card } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDate, timeAgo } from "@/lib/format";
import { canModerate, getCurrentUser } from "@/lib/session";

async function getThread(id: string) {
  return db.thread.findUnique({
    where: { id },
    include: {
      forum: { select: { slug: true, title: true } },
      posts: {
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { id: true, name: true, roles: true } },
          _count: { select: { votes: true } },
        },
      },
    },
  });
}

export async function generateMetadata({ params }: PageProps<"/threads/[id]">): Promise<Metadata> {
  const t = await getThread((await params).id);
  return { title: t?.title ?? "Thread" };
}

export default async function ThreadPage({ params }: PageProps<"/threads/[id]">) {
  const { id } = await params;
  const [thread, user] = await Promise.all([getThread(id), getCurrentUser()]);
  if (!thread) notFound();

  const mod = canModerate(user);
  const isAuthor = user?.id === thread.authorId;
  const myVotes = user
    ? new Set(
        (await db.postVote.findMany({ where: { userId: user.id, postId: { in: thread.posts.map((p) => p.id) } }, select: { postId: true } })).map(
          (v) => v.postId,
        ),
      )
    : new Set<string>();
  const [first, ...replies] = thread.posts.filter((p) => mod || !p.hidden);
  // Show the accepted answer first, then the rest by votes and date.
  replies.sort((a, b) => {
    if (a.id === thread.acceptedPostId) return -1;
    if (b.id === thread.acceptedPostId) return 1;
    return b._count.votes - a._count.votes || a.createdAt.getTime() - b.createdAt.getTime();
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href={`/forums/${thread.forum.slug}`} className="text-sm text-ink-2 hover:text-ink">← {thread.forum.title}</Link>
      <h1 className="mt-2 flex flex-wrap items-center gap-2 font-serif text-3xl font-bold leading-tight">
        {thread.title}
      </h1>
      <div className="mt-2 flex flex-wrap gap-2">
        {thread.pinned && <Badge tone="sky">Pinned</Badge>}
        {thread.locked && <Badge>Locked</Badge>}
        {thread.acceptedPostId && <Badge tone="ok">Answered</Badge>}
      </div>
      {mod && (
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <form action={moderateThread.bind(null, thread.id, thread.pinned ? "unpin" : "pin")}>
            <button className="btn-ghost">{thread.pinned ? "Unpin" : "Pin"}</button>
          </form>
          <form action={moderateThread.bind(null, thread.id, thread.locked ? "unlock" : "lock")}>
            <button className="btn-ghost">{thread.locked ? "Unlock" : "Lock"}</button>
          </form>
        </div>
      )}

      <div className="mt-6 space-y-4">
        {first && renderPost(first, true)}
        {replies.length > 0 && (
          <h2 className="pt-4 font-serif text-xl font-bold">
            {replies.length} {replies.length === 1 ? "reply" : "replies"}
          </h2>
        )}
        {replies.map((p) => renderPost(p))}
      </div>

      <div className="mt-8">
        {thread.locked && !mod ? (
          <Card><p className="text-ink-2">This thread is locked. New replies are closed.</p></Card>
        ) : user ? (
          <Card><ReplyForm action={replyToThread.bind(null, thread.id)} /></Card>
        ) : (
          <Card>
            <p className="text-ink-2">Sign in to reply.</p>
            <Link href={`/login?next=/threads/${thread.id}`} className="btn-primary mt-3">Sign in</Link>
          </Card>
        )}
      </div>
    </div>
  );

  function renderPost(post: NonNullable<typeof first>, isQuestion = false) {
    const accepted = post.id === thread!.acceptedPostId;
    const staff = post.author.roles.some((r) => r === "TEACHER" || r === "ADMIN");
    return (
      <Card key={post.id} className={`${accepted ? "border-ok ring-1 ring-ok" : ""} ${post.hidden ? "opacity-60" : ""}`}>
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sky text-xs font-bold">{post.author.name[0]}</span>
          <span className="font-semibold">{post.author.name}</span>
          {staff && <Badge tone="brick">Teacher</Badge>}
          <span className="text-ink-2" title={formatDate(post.createdAt)}>{timeAgo(post.createdAt)}</span>
          {accepted && <Badge tone="ok">✓ Accepted answer</Badge>}
          {post.hidden && <Badge>Hidden by a moderator</Badge>}
        </div>
        <Markdown>{post.body}</Markdown>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          {user && user.id !== post.author.id ? (
            <form action={toggleVote.bind(null, post.id)}>
              <button className={`btn-ghost ${myVotes.has(post.id) ? "border-brick text-brick" : ""}`} aria-pressed={myVotes.has(post.id)}>
                ▲ {post._count.votes}
              </button>
            </form>
          ) : (
            <span className="text-ink-2">▲ {post._count.votes}</span>
          )}
          {!isQuestion && (isAuthor || mod) && (
            <form action={toggleAccepted.bind(null, thread!.id, post.id)}>
              <button className="btn-ghost">{accepted ? "Unmark answer" : "Mark as answer"}</button>
            </form>
          )}
          {mod && (
            <form action={setPostHidden.bind(null, post.id, !post.hidden)}>
              <button className="text-ink-2 underline underline-offset-2">{post.hidden ? "Unhide" : "Hide"}</button>
            </form>
          )}
        </div>
      </Card>
    );
  }
}
