"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";
import { db } from "@/lib/db";
import { requireAdmin, requireCourseManager, requireLessonManager, requireStaff } from "@/lib/permissions";
import { hasRole } from "@/lib/session";
import { uniqueSlug } from "@/lib/slug";
import { deleteUpload } from "@/lib/storage";
import { fieldErrors, type FormState } from "@/lib/validation";

const optionalInt = (min: number, max: number) =>
  z.preprocess((v) => (v === "" || v === null || v === undefined ? null : Number(v)), z.number().int().min(min).max(max).nullable());

const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

// ---------- Courses ----------

const CourseSchema = z.object({
  title: z.string().trim().min(3, { error: "Give the course a title (at least 3 characters)." }).max(120),
  summary: z.string().trim().max(300, { error: "Keep the summary under 300 characters." }),
  description: z.string().trim().max(20000),
  programmeId: z.string().trim().min(1, { error: "Choose a programme." }),
  year: optionalInt(1, 6),
  semester: optionalInt(1, 2),
  credits: optionalInt(1, 60),
  published: checkbox,
});

function parseCourse(formData: FormData) {
  return CourseSchema.safeParse({
    title: formData.get("title"),
    summary: formData.get("summary") ?? "",
    description: formData.get("description") ?? "",
    programmeId: formData.get("programmeId") ?? "",
    year: formData.get("year"),
    semester: formData.get("semester"),
    credits: formData.get("credits"),
    published: formData.get("published"),
  });
}

export async function createCourse(_state: FormState, formData: FormData): Promise<FormState> {
  const user = await requireStaff();
  const parsed = parseCourse(formData);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const data = parsed.data;
  if (!(await db.programme.findUnique({ where: { id: data.programmeId }, select: { id: true } }))) {
    return { errors: { programmeId: ["Choose a programme."] } };
  }
  const slug = await uniqueSlug(data.title, async (s) => !!(await db.course.findUnique({ where: { slug: s }, select: { id: true } })));
  const course = await db.course.create({
    data: {
      ...data,
      slug,
      teachers: { create: { userId: user.id } },
      forums: {
        create: {
          slug: `course-${slug}`,
          title: `${data.title} Q&A`,
          description: `Questions and discussion about ${data.title}.`,
          scope: "COURSE",
        },
      },
    },
  });
  redirect(`/manage/courses/${course.id}`);
}

export async function updateCourse(courseId: string, _state: FormState, formData: FormData): Promise<FormState> {
  await requireCourseManager(courseId);
  const parsed = parseCourse(formData);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  if (!(await db.programme.findUnique({ where: { id: parsed.data.programmeId }, select: { id: true } }))) {
    return { errors: { programmeId: ["Choose a programme."] } };
  }
  const course = await db.course.update({ where: { id: courseId }, data: { ...parsed.data, isDemo: false } });
  revalidatePath(`/manage/courses/${courseId}`);
  revalidatePath(`/courses/${course.slug}`);
  return { message: "Saved." };
}

/** Removes every stored file of the given lessons or course from disk. */
async function deleteStoredFiles(where: { lessonIds?: string[]; courseId?: string }) {
  const attachments = await db.attachment.findMany({
    where: where.courseId ? { lesson: { section: { courseId: where.courseId } } } : { lessonId: { in: where.lessonIds ?? [] } },
    select: { storageKey: true },
  });
  const media = where.courseId ? await db.media.findMany({ where: { courseId: where.courseId }, select: { storageKey: true } }) : [];
  for (const f of [...attachments, ...media]) await deleteUpload(f.storageKey);
}

export async function deleteCourse(courseId: string) {
  await requireCourseManager(courseId);
  await deleteStoredFiles({ courseId });
  await db.course.delete({ where: { id: courseId } });
  redirect("/manage");
}

export async function addTeacher(courseId: string, _state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const user = await db.user.findUnique({ where: { email } });
  if (!user) return { message: "No account with this email. The person has to sign up first." };
  await db.$transaction([
    db.courseTeacher.upsert({
      where: { courseId_userId: { courseId, userId: user.id } },
      create: { courseId, userId: user.id },
      update: {},
    }),
    // Teaching a course needs the teacher role.
    ...(hasRole(user, "TEACHER") ? [] : [db.user.update({ where: { id: user.id }, data: { roles: { push: "TEACHER" } } })]),
  ]);
  revalidatePath(`/manage/courses/${courseId}`);
  return { message: `${user.name} can now edit this course.` };
}

export async function removeTeacher(courseId: string, userId: string) {
  await requireAdmin();
  await db.courseTeacher.deleteMany({ where: { courseId, userId } });
  revalidatePath(`/manage/courses/${courseId}`);
}

// ---------- Sections ----------

const TitleSchema = z.string().trim().min(1, { error: "Enter a title." }).max(120);

export async function addSection(courseId: string, formData: FormData) {
  await requireCourseManager(courseId);
  const title = TitleSchema.safeParse(formData.get("title"));
  if (!title.success) return;
  const last = await db.section.findFirst({ where: { courseId }, orderBy: { position: "desc" }, select: { position: true } });
  await db.section.create({ data: { courseId, title: title.data, position: (last?.position ?? -1) + 1 } });
  revalidatePath(`/manage/courses/${courseId}`);
}

async function sectionCourse(sectionId: string) {
  const section = await db.section.findUnique({ where: { id: sectionId }, select: { id: true, courseId: true } });
  if (!section) return null;
  await requireCourseManager(section.courseId);
  return section;
}

export async function renameSection(sectionId: string, formData: FormData) {
  const section = await sectionCourse(sectionId);
  const title = TitleSchema.safeParse(formData.get("title"));
  if (!section || !title.success) return;
  await db.section.update({ where: { id: sectionId }, data: { title: title.data } });
  revalidatePath(`/manage/courses/${section.courseId}`);
}

export async function deleteSection(sectionId: string) {
  const section = await sectionCourse(sectionId);
  if (!section) return;
  const lessons = await db.lesson.findMany({ where: { sectionId }, select: { id: true } });
  await deleteStoredFiles({ lessonIds: lessons.map((l) => l.id) });
  await db.section.delete({ where: { id: sectionId } });
  revalidatePath(`/manage/courses/${section.courseId}`);
}

/** Swaps an item with its neighbour and rewrites positions as 0, 1, 2, ... */
function reorder<T extends { id: string }>(items: T[], id: string, direction: "up" | "down") {
  const i = items.findIndex((x) => x.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i === -1 || j < 0 || j >= items.length) return null;
  const next = [...items];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export async function moveSection(sectionId: string, direction: "up" | "down") {
  const section = await sectionCourse(sectionId);
  if (!section) return;
  const all = await db.section.findMany({ where: { courseId: section.courseId }, orderBy: { position: "asc" }, select: { id: true } });
  const next = reorder(all, sectionId, direction);
  if (!next) return;
  await db.$transaction(next.map((s, position) => db.section.update({ where: { id: s.id }, data: { position } })));
  revalidatePath(`/manage/courses/${section.courseId}`);
}

// ---------- Lessons and quizzes ----------

export async function addLesson(sectionId: string, kind: "TEXT" | "QUIZ", formData: FormData) {
  const section = await sectionCourse(sectionId);
  const title = TitleSchema.safeParse(formData.get("title"));
  if (!section || !title.success) return;
  const last = await db.lesson.findFirst({ where: { sectionId }, orderBy: { position: "desc" }, select: { position: true } });
  const lesson = await db.lesson.create({
    data: {
      sectionId,
      kind,
      title: title.data,
      position: (last?.position ?? -1) + 1,
      // New items start hidden so students never see a half-written lesson.
      published: false,
      quiz: kind === "QUIZ" ? { create: {} } : undefined,
    },
  });
  redirect(`/manage/lessons/${lesson.id}`);
}

const LessonSchema = z.object({
  title: TitleSchema,
  body: z.string().max(200_000, { error: "This lesson is too long." }),
  videoUrl: z.string().trim().max(500),
  durationMinutes: optionalInt(1, 600),
  isFreePreview: checkbox,
  published: checkbox,
});

/** Turns a normal YouTube or Vimeo link into its embeddable form. Returns null for anything else. */
function toEmbedUrl(input: string) {
  if (!input) return "";
  try {
    const url = new URL(input);
    const host = url.hostname.replace(/^www\./, "");
    let id: string | null = null;
    if (host === "youtu.be") id = url.pathname.slice(1);
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (url.pathname === "/watch") id = url.searchParams.get("v");
      else if (url.pathname.startsWith("/embed/") || url.pathname.startsWith("/shorts/")) id = url.pathname.split("/")[2];
    }
    if (id && /^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const vimeoId = url.pathname.split("/").filter(Boolean).pop();
      if (vimeoId && /^\d+$/.test(vimeoId)) return `https://player.vimeo.com/video/${vimeoId}`;
    }
  } catch {
    /* fall through */
  }
  return null;
}

export async function updateLesson(lessonId: string, _state: FormState, formData: FormData): Promise<FormState> {
  const { courseId, courseSlug } = await requireLessonManager(lessonId);
  const parsed = LessonSchema.safeParse({
    title: formData.get("title"),
    body: formData.get("body") ?? "",
    videoUrl: formData.get("videoUrl") ?? "",
    durationMinutes: formData.get("durationMinutes"),
    isFreePreview: formData.get("isFreePreview"),
    published: formData.get("published"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const videoUrl = toEmbedUrl(parsed.data.videoUrl);
  if (videoUrl === null) return { errors: { videoUrl: ["Paste a YouTube or Vimeo link, or leave this empty and upload a video file below."] } };
  await db.lesson.update({ where: { id: lessonId }, data: { ...parsed.data, videoUrl: videoUrl || null } });
  revalidatePath(`/manage/lessons/${lessonId}`);
  revalidatePath(`/manage/courses/${courseId}`);
  revalidatePath(`/courses/${courseSlug}`, "layout");
  return { message: "Saved." };
}

export async function setLessonPublished(lessonId: string, published: boolean) {
  const { courseId, courseSlug } = await requireLessonManager(lessonId);
  await db.lesson.update({ where: { id: lessonId }, data: { published } });
  revalidatePath(`/manage/courses/${courseId}`);
  revalidatePath(`/courses/${courseSlug}`, "layout");
}

export async function deleteLesson(lessonId: string) {
  const { courseId } = await requireLessonManager(lessonId);
  await deleteStoredFiles({ lessonIds: [lessonId] });
  await db.lesson.delete({ where: { id: lessonId } });
  redirect(`/manage/courses/${courseId}`);
}

export async function moveLesson(lessonId: string, direction: "up" | "down") {
  const { courseId } = await requireLessonManager(lessonId);
  const lesson = await db.lesson.findUniqueOrThrow({ where: { id: lessonId }, select: { sectionId: true } });
  const all = await db.lesson.findMany({ where: { sectionId: lesson.sectionId }, orderBy: { position: "asc" }, select: { id: true } });
  const next = reorder(all, lessonId, direction);
  if (!next) return;
  await db.$transaction(next.map((l, position) => db.lesson.update({ where: { id: l.id }, data: { position } })));
  revalidatePath(`/manage/courses/${courseId}`);
}

export async function deleteAttachment(attachmentId: string) {
  const attachment = await db.attachment.findUnique({ where: { id: attachmentId } });
  if (!attachment) return;
  await requireLessonManager(attachment.lessonId);
  await db.attachment.delete({ where: { id: attachmentId } });
  await deleteUpload(attachment.storageKey);
  revalidatePath(`/manage/lessons/${attachment.lessonId}`);
}

// ---------- Quiz settings and questions ----------

const QuizSettingsSchema = z.object({
  timeLimitMinutes: optionalInt(1, 600),
  maxAttempts: optionalInt(1, 100),
  passPercent: z.coerce.number().int().min(0).max(100),
  wrongPenalty: z.coerce.number().min(0).max(10),
  shuffleQuestions: checkbox,
  shuffleChoices: checkbox,
  showAnswers: checkbox,
});

export async function updateQuizSettings(lessonId: string, _state: FormState, formData: FormData): Promise<FormState> {
  await requireLessonManager(lessonId);
  const parsed = QuizSettingsSchema.safeParse({
    timeLimitMinutes: formData.get("timeLimitMinutes"),
    maxAttempts: formData.get("maxAttempts"),
    passPercent: formData.get("passPercent"),
    wrongPenalty: formData.get("wrongPenalty") || 0,
    shuffleQuestions: formData.get("shuffleQuestions"),
    shuffleChoices: formData.get("shuffleChoices"),
    showAnswers: formData.get("showAnswers"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  await db.quiz.update({ where: { lessonId }, data: parsed.data });
  revalidatePath(`/manage/lessons/${lessonId}`);
  return { message: "Quiz settings saved." };
}

const QuestionSchema = z
  .object({
    type: z.enum(["SINGLE", "MULTIPLE"]),
    text: z.string().trim().min(1, { error: "Write the question." }).max(10000),
    explanation: z.string().trim().max(10000),
    points: z.number().min(0.25, { error: "Points must be at least 0.25." }).max(100),
    choices: z
      .array(z.object({ id: z.string().optional(), text: z.string().trim().min(1, { error: "Fill in every answer option or remove the empty ones." }).max(2000), isCorrect: z.boolean() }))
      .min(2, { error: "Add at least two answer options." })
      .max(10),
  })
  .superRefine((q, ctx) => {
    const correct = q.choices.filter((c) => c.isCorrect).length;
    if (correct === 0) ctx.addIssue({ code: "custom", path: ["choices"], message: "Mark the correct answer." });
    if (q.type === "SINGLE" && correct > 1) {
      ctx.addIssue({ code: "custom", path: ["choices"], message: "A single-answer question can have only one correct option. Switch to “several answers” or untick the extras." });
    }
  });

export type QuestionInput = z.input<typeof QuestionSchema>;

/** Creates a question (questionId = null) or updates one, keeping existing option ids so past attempts still match. */
export async function saveQuestion(lessonId: string, questionId: string | null, input: QuestionInput): Promise<FormState> {
  await requireLessonManager(lessonId);
  const quiz = await db.quiz.findUnique({ where: { lessonId }, select: { id: true } });
  if (!quiz) return { message: "This quiz no longer exists." };
  const parsed = QuestionSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const { choices, ...fields } = parsed.data;

  if (!questionId) {
    const last = await db.question.findFirst({ where: { quizId: quiz.id }, orderBy: { position: "desc" }, select: { position: true } });
    await db.question.create({
      data: {
        ...fields,
        quizId: quiz.id,
        position: (last?.position ?? -1) + 1,
        choices: { create: choices.map((c, position) => ({ text: c.text, isCorrect: c.isCorrect, position })) },
      },
    });
  } else {
    const existing = await db.question.findFirst({ where: { id: questionId, quizId: quiz.id }, include: { choices: { select: { id: true } } } });
    if (!existing) return { message: "This question no longer exists." };
    const existingIds = new Set(existing.choices.map((c) => c.id));
    const keptIds = choices.map((c) => c.id).filter((id): id is string => !!id && existingIds.has(id));
    await db.$transaction([
      db.question.update({ where: { id: questionId }, data: fields }),
      db.choice.deleteMany({ where: { questionId, id: { notIn: keptIds } } }),
      ...choices.map((c, position) =>
        c.id && existingIds.has(c.id)
          ? db.choice.update({ where: { id: c.id }, data: { text: c.text, isCorrect: c.isCorrect, position } })
          : db.choice.create({ data: { questionId, text: c.text, isCorrect: c.isCorrect, position } }),
      ),
    ]);
  }
  revalidatePath(`/manage/lessons/${lessonId}`);
  redirect(`/manage/lessons/${lessonId}#questions`);
}

export async function deleteQuestion(lessonId: string, questionId: string) {
  await requireLessonManager(lessonId);
  await db.question.deleteMany({ where: { id: questionId, quiz: { lessonId } } });
  revalidatePath(`/manage/lessons/${lessonId}`);
}

export async function moveQuestion(lessonId: string, questionId: string, direction: "up" | "down") {
  await requireLessonManager(lessonId);
  const all = await db.question.findMany({ where: { quiz: { lessonId } }, orderBy: { position: "asc" }, select: { id: true } });
  const next = reorder(all, questionId, direction);
  if (!next) return;
  await db.$transaction(next.map((q, position) => db.question.update({ where: { id: q.id }, data: { position } })));
  revalidatePath(`/manage/lessons/${lessonId}`);
}
