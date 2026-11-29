import type { Metadata } from "next";
import { VideoEmbed } from "@/components/video-embed";
import Link from "next/link";
import { notFound } from "next/navigation";
import { setLessonComplete } from "@/app/actions/learning";
import { allLessons, getCompletedIds, getCourseOutline } from "@/lib/courses";
import { db } from "@/lib/db";
import { canManageCourse } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { formatBytes } from "@/lib/format";
import { Markdown } from "@/components/markdown";
import { QuizPanel } from "@/components/quiz/quiz-panel";
import { Card, DemoNotice } from "@/components/ui";

type Props = PageProps<"/courses/[slug]/lessons/[lessonId]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lesson = await db.lesson.findUnique({ where: { id: (await params).lessonId }, select: { title: true } });
  return { title: lesson?.title ?? "Lesson" };
}

export default async function LessonPage({ params }: Props) {
  const { slug, lessonId } = await params;
  const [course, user] = await Promise.all([getCourseOutline(slug), getCurrentUser()]);
  if (!course) notFound();
  const manager = await canManageCourse(user, course.id);
  if (!course.published && !manager) notFound();

  const lesson = await db.lesson.findFirst({
    where: { id: lessonId, section: { courseId: course.id } },
    include: { attachments: { orderBy: { createdAt: "asc" } } },
  });
  if (!lesson || (!lesson.published && !manager)) notFound();

  const lessons = allLessons(course);
  const index = lessons.findIndex((l) => l.id === lessonId);
  const completed = await getCompletedIds(user?.id, lessons.map((l) => l.id));
  const prev = index > 0 ? lessons[index - 1] : undefined;
  const next = index >= 0 ? lessons[index + 1] : undefined;
  const isQuiz = lesson.kind === "QUIZ";
  // Quizzes always need an account, because attempts and scores are saved.
  const canView = !!user || (lesson.isFreePreview && !isQuiz);
  const done = completed.has(lesson.id);
  const here = `/courses/${slug}/lessons/${lesson.id}`;
  const videos = lesson.attachments.filter((a) => a.mimeType.startsWith("video/"));
  const files = lesson.attachments.filter((a) => !a.mimeType.startsWith("video/"));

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
                      <span className={completed.has(l.id) ? "text-ok" : "opacity-40"}>{completed.has(l.id) ? "✓" : l.kind === "QUIZ" ? "?" : "○"}</span>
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
        {manager && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-sky-2 px-3 py-2 text-sm">
            <span>{lesson.published ? "You can edit this page." : "Hidden from students (not published)."}</span>
            <Link href={`/manage/lessons/${lesson.id}`} className="font-semibold underline underline-offset-2">Edit {isQuiz ? "quiz" : "lesson"}</Link>
          </div>
        )}
        {course.isDemo && <div className="mb-4"><DemoNotice /></div>}

        {!canView ? (
          <Card className="p-8 text-center">
            <h1 className="font-serif text-2xl font-bold">{lesson.title}</h1>
            <p className="mt-2 text-ink-2">Sign in with a free account to {isQuiz ? "take this quiz" : "read this lesson"}.</p>
            <Link href={`/login?next=${encodeURIComponent(here)}`} className="btn-primary mt-4">Sign in</Link>
          </Card>
        ) : isQuiz ? (
          <QuizPanel lessonId={lesson.id} title={lesson.title} intro={lesson.body} userId={user!.id} />
        ) : (
          <Card className="p-6 sm:p-10">
            {lesson.videoUrl && isEmbeddableVideo(lesson.videoUrl) && (
              <div className="mb-6 aspect-video overflow-hidden rounded-xl bg-ink">
                <VideoEmbed src={lesson.videoUrl} title={lesson.title} />
              </div>
            )}
            {videos.map((v) => (
              <video key={v.id} controls preload="metadata" className="mb-6 w-full rounded-xl bg-ink" src={`/files/${v.id}`}>
                <a href={`/files/${v.id}`}>{v.name}</a>
              </video>
            ))}
            {lesson.body.trim() ? <Markdown>{lesson.body}</Markdown> : <h1 className="font-serif text-3xl font-bold">{lesson.title}</h1>}
            {files.length > 0 && (
              <div className="mt-8 border-t border-line pt-6">
                <h2 className="font-serif text-lg font-bold">Materials</h2>
                <ul className="mt-3 space-y-2">
                  {files.map((a) => (
                    <li key={a.id}>
                      <a href={`/files/${a.id}`} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 hover:border-ink-2">
                        <span className="min-w-0 truncate font-medium">{a.name}</span>
                        <span className="shrink-0 text-xs text-ink-2">{formatBytes(a.sizeBytes)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {prev ? <Link href={`/courses/${slug}/lessons/${prev.id}`} className="btn-ghost">← Previous</Link> : <span />}
          {user && canView && !isQuiz && (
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
