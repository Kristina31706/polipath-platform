import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { setLessonComplete } from "@/app/actions/learning";
import { allLessons, getCompletedIds, getCourseOutline } from "@/lib/courses";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { Markdown } from "@/components/markdown";
import { Card, DemoNotice } from "@/components/ui";

type Props = PageProps<"/courses/[slug]/lessons/[lessonId]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lesson = await db.lesson.findUnique({ where: { id: (await params).lessonId }, select: { title: true } });
  return { title: lesson?.title ?? "Lesson" };
}

export default async function LessonPage({ params }: Props) {
  const { slug, lessonId } = await params;
  const [course, user] = await Promise.all([getCourseOutline(slug), getCurrentUser()]);
  if (!course || !course.published) notFound();

  const lessons = allLessons(course);
  const index = lessons.findIndex((l) => l.id === lessonId);
  if (index === -1) notFound();
  const lesson = await db.lesson.findUniqueOrThrow({ where: { id: lessonId }, include: { attachments: true } });
  const completed = await getCompletedIds(user?.id, lessons.map((l) => l.id));
  const prev = lessons[index - 1];
  const next = lessons[index + 1];
  const canView = lesson.isFreePreview || !!user;
  const done = completed.has(lesson.id);

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[260px_1fr]">
      <nav aria-label="Course lessons" className="order-2 lg:order-1">
        <Link href={`/courses/${slug}`} className="text-sm font-semibold hover:text-brick">← {course.title}</Link>
        <div className="mt-4 space-y-4">
          {course.sections.map((s) => (
            <div key={s.id}>
              <p className="eyebrow mb-1">{s.title}</p>
              <ul>
                {s.lessons.map((l) => (
                  <li key={l.id}>
                    <Link
                      href={`/courses/${slug}/lessons/${l.id}`}
                      aria-current={l.id === lesson.id ? "page" : undefined}
                      className={`flex gap-2 rounded-lg px-2 py-1.5 text-sm ${l.id === lesson.id ? "bg-ink text-paper" : "hover:bg-paper-2"}`}
                    >
                      <span className={completed.has(l.id) ? "text-ok" : "opacity-40"}>{completed.has(l.id) ? "✓" : "○"}</span>
                      {l.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <article className="order-1 min-w-0 lg:order-2">
        {course.isDemo && <div className="mb-4"><DemoNotice /></div>}
        {canView ? (
          <Card className="p-6 sm:p-10">
            {lesson.videoUrl && isEmbeddableVideo(lesson.videoUrl) && (
              <div className="mb-6 aspect-video overflow-hidden rounded-xl bg-ink">
                <iframe src={lesson.videoUrl} title={lesson.title} className="h-full w-full" allowFullScreen />
              </div>
            )}
            <Markdown>{lesson.body}</Markdown>
            {lesson.attachments.length > 0 && (
              <div className="mt-8 border-t border-line pt-6">
                <h2 className="font-serif text-lg font-bold">Materials</h2>
                <ul className="mt-2 space-y-1">
                  {lesson.attachments.map((a) => (
                    <li key={a.id}>
                      <a href={a.url} className="text-brick underline underline-offset-2" target="_blank" rel="noreferrer">{a.name}</a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        ) : (
          <Card className="p-8 text-center">
            <h1 className="font-serif text-2xl font-bold">{lesson.title}</h1>
            <p className="mt-2 text-ink-2">Sign in with a free account to read this lesson.</p>
            <Link href={`/login?next=/courses/${slug}/lessons/${lesson.id}`} className="btn-primary mt-4">Sign in</Link>
          </Card>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {prev ? <Link href={`/courses/${slug}/lessons/${prev.id}`} className="btn-ghost">← Previous</Link> : <span />}
          {user && canView && (
            <form action={setLessonComplete.bind(null, lesson.id, !done)}>
              <button className={done ? "btn-ghost" : "btn-secondary"}>{done ? "✓ Completed (undo)" : "Mark as complete"}</button>
            </form>
          )}
          {next ? <Link href={`/courses/${slug}/lessons/${next.id}`} className="btn-primary">Next →</Link> : <span />}
        </div>
      </article>
    </div>
  );
}

/** Only embed videos from trusted hosts. */
function isEmbeddableVideo(url: string) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && ["www.youtube-nocookie.com", "www.youtube.com", "player.vimeo.com"].includes(hostname);
  } catch {
    return false;
  }
}
