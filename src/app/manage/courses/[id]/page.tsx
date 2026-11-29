import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addLesson,
  addSection,
  addTeacher,
  deleteCourse,
  deleteSection,
  moveLesson,
  moveSection,
  removeTeacher,
  renameSection,
  setLessonPublished,
  updateCourse,
} from "@/app/actions/manage";
import { ConfirmButton } from "@/components/manage/confirm-button";
import { AddTeacherForm, CourseForm } from "@/components/manage/forms";
import { Badge, Card } from "@/components/ui";
import { db } from "@/lib/db";
import { requireCourseManager } from "@/lib/permissions";
import { hasRole } from "@/lib/session";

export const metadata: Metadata = { title: "Edit course" };

const arrow = "flex h-7 w-7 items-center justify-center rounded-md border border-line bg-white text-sm hover:border-ink-2 disabled:opacity-30";

export default async function ManageCoursePage({ params }: PageProps<"/manage/courses/[id]">) {
  const { id } = await params;
  const user = await requireCourseManager(id);
  const [course, programmes] = await Promise.all([
    db.course.findUnique({
      where: { id },
      include: {
        teachers: { include: { user: { select: { id: true, name: true, email: true } } } },
        _count: { select: { enrollments: true } },
        sections: {
          orderBy: { position: "asc" },
          include: { lessons: { orderBy: { position: "asc" }, include: { quiz: { select: { _count: { select: { questions: true } } } }, _count: { select: { attachments: true } } } } },
        },
      },
    }),
    db.programme.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!course) notFound();
  const isAdmin = hasRole(user, "ADMIN");

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/manage" className="text-sm text-ink-2 hover:text-ink">← Courses</Link>
        <div className="flex gap-2">
          <Link href={`/manage/courses/${id}/students`} className="btn-ghost">Students ({course._count.enrollments})</Link>
          <Link href={`/courses/${course.slug}`} className="btn-ghost">View as student →</Link>
        </div>
      </div>
      <h1 className="mt-3 flex flex-wrap items-center gap-3 font-serif text-3xl font-bold">
        {course.title}
        {course.published ? <Badge tone="ok">Published</Badge> : <Badge>Hidden</Badge>}
      </h1>

      <h2 className="mt-8 mb-3 font-serif text-2xl font-bold">Content</h2>
      <div className="space-y-5">
        {course.sections.map((section, si) => (
          <Card key={section.id} className="p-0">
            <div className="flex flex-wrap items-center gap-2 border-b border-line bg-paper-2/60 px-4 py-3">
              <form action={renameSection.bind(null, section.id)} className="flex min-w-0 flex-1 items-center gap-2">
                <input name="title" defaultValue={section.title} required maxLength={120} aria-label="Section title" className="input min-w-0 flex-1 py-1.5 font-semibold" />
                <button className="btn-ghost shrink-0 py-1.5">Rename</button>
              </form>
              <form action={moveSection.bind(null, section.id, "up")}><button className={arrow} disabled={si === 0} aria-label="Move section up">↑</button></form>
              <form action={moveSection.bind(null, section.id, "down")}><button className={arrow} disabled={si === course.sections.length - 1} aria-label="Move section down">↓</button></form>
              <form action={deleteSection.bind(null, section.id)}>
                <ConfirmButton message={`Delete the section “${section.title}” and everything inside it? This cannot be undone.`}>Delete</ConfirmButton>
              </form>
            </div>

            <ul className="divide-y divide-line">
              {section.lessons.length === 0 && <li className="px-4 py-3 text-sm text-ink-2">Nothing here yet. Add a lesson or a quiz below.</li>}
              {section.lessons.map((l, li) => (
                <li key={l.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5">
                  <Link href={`/manage/lessons/${l.id}`} className="min-w-0 flex-1 hover:text-brick">
                    <span className="font-medium">{l.title}</span>
                    <span className="ml-2 text-sm text-ink-2">
                      {l.kind === "QUIZ" ? `Quiz · ${l.quiz?._count.questions ?? 0} questions` : `Lesson${l._count.attachments ? ` · ${l._count.attachments} file${l._count.attachments === 1 ? "" : "s"}` : ""}`}
                    </span>
                  </Link>
                  <form action={setLessonPublished.bind(null, l.id, !l.published)}>
                    <button className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${l.published ? "bg-ok/10 text-ok" : "bg-paper-2 text-ink-2"}`} title={l.published ? "Click to hide from students" : "Click to publish"}>
                      {l.published ? "Published" : "Hidden"}
                    </button>
                  </form>
                  <form action={moveLesson.bind(null, l.id, "up")}><button className={arrow} disabled={li === 0} aria-label="Move up">↑</button></form>
                  <form action={moveLesson.bind(null, l.id, "down")}><button className={arrow} disabled={li === section.lessons.length - 1} aria-label="Move down">↓</button></form>
                  <Link href={`/manage/lessons/${l.id}`} className="btn-ghost py-1">Edit</Link>
                </li>
              ))}
            </ul>

            <div className="grid gap-3 border-t border-line px-4 py-3 sm:grid-cols-2">
              <form action={addLesson.bind(null, section.id, "TEXT")} className="flex gap-2">
                <input name="title" required maxLength={120} placeholder="New lesson title" aria-label="New lesson title" className="input py-1.5" />
                <button className="btn-secondary shrink-0 py-1.5">+ Lesson</button>
              </form>
              <form action={addLesson.bind(null, section.id, "QUIZ")} className="flex gap-2">
                <input name="title" required maxLength={120} placeholder="New quiz title" aria-label="New quiz title" className="input py-1.5" />
                <button className="btn-secondary shrink-0 py-1.5">+ Quiz</button>
              </form>
            </div>
          </Card>
        ))}

        <Card>
          <form action={addSection.bind(null, id)} className="flex flex-wrap items-end gap-2">
            <div className="min-w-0 flex-1">
              <label htmlFor="new-section" className="label">Add a section <span className="font-normal text-ink-2">(for example “Week 1” or “Unit 1: Limits”)</span></label>
              <input id="new-section" name="title" required maxLength={120} className="input" />
            </div>
            <button className="btn-primary">+ Section</button>
          </form>
        </Card>
      </div>

      <h2 className="mt-10 mb-3 font-serif text-2xl font-bold">Course details</h2>
      <Card>
        <CourseForm
          action={updateCourse.bind(null, id)}
          courseId={id}
          programmes={programmes}
          submitLabel="Save details"
          values={{
            title: course.title,
            summary: course.summary,
            description: course.description === course.summary ? "" : course.description,
            programmeId: course.programmeId ?? "",
            year: course.year,
            semester: course.semester,
            credits: course.credits,
            published: course.published,
          }}
        />
      </Card>

      <h2 className="mt-10 mb-3 font-serif text-2xl font-bold">Teachers</h2>
      <Card>
        <ul className="divide-y divide-line">
          {course.teachers.length === 0 && <li className="py-2 text-sm text-ink-2">No teacher assigned.</li>}
          {course.teachers.map((t) => (
            <li key={t.userId} className="flex items-center justify-between gap-3 py-2">
              <span>{t.user.name} <span className="text-sm text-ink-2">{t.user.email}</span></span>
              {isAdmin && (
                <form action={removeTeacher.bind(null, id, t.userId)}>
                  <ConfirmButton message={`Remove ${t.user.name} from this course?`}>Remove</ConfirmButton>
                </form>
              )}
            </li>
          ))}
        </ul>
        {isAdmin ? <AddTeacherForm action={addTeacher.bind(null, id)} /> : <p className="mt-2 text-sm text-ink-2">An admin can add or remove teachers.</p>}
      </Card>

      <h2 className="mt-10 mb-3 font-serif text-2xl font-bold">Delete course</h2>
      <Card>
        <p className="text-sm text-ink-2">Deletes the course with all its lessons, files, quizzes, results and its forum. This cannot be undone.</p>
        <form action={deleteCourse.bind(null, id)} className="mt-3">
          <ConfirmButton className="btn-ghost border-brick text-brick" message={`Delete “${course.title}” and everything in it? This cannot be undone.`}>Delete this course</ConfirmButton>
        </form>
      </Card>
    </>
  );
}
