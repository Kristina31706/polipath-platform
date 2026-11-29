/**
 * DEMO content for development and previews only. Never run this on the live site:
 * it creates accounts with a publicly known password.
 *
 * Everything created here is placeholder material (courses are flagged isDemo)
 * and is NOT the official study plan of any programme.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to load demo data in production.");
  process.exit(1);
}

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

type QuestionSeed = { text: string; choices: [string, boolean][]; explanation: string; multiple?: boolean };
type ItemSeed =
  | { kind: "TEXT"; title: string; free?: boolean }
  | { kind: "QUIZ"; title: string; timeLimit?: number; penalty?: number; questions: QuestionSeed[] };
type SectionSeed = { title: string; items: ItemSeed[] };

const lessonBody = (title: string, course: string) => `# ${title}

> **Demo lesson.** This text shows how a lesson looks on PoliPath. A teacher replaces it with the real material for *${course}*.

## What you will learn

- The key ideas of this topic, explained in plain English
- Worked examples, step by step
- Practice questions at the end

## Notes

Lessons support **Markdown**: headings, lists, tables, links and images.

| Concept | Why it matters |
| --- | --- |
| Example A | It comes up in the exam every year |
| Example B | You need it for the next lesson |
`;

const sampleQuestions: QuestionSeed[] = [
  {
    text: "What is the next number in the sequence?\n\n**2, 6, 18, 54, …**",
    choices: [["108", false], ["162", true], ["72", false], ["216", false]],
    explanation: "Each number is the previous one multiplied by 3, so 54 × 3 = 162.",
  },
  {
    text: "All architects can draw. Marta is an architect. Which statement must be true?",
    choices: [["Marta can draw.", true], ["Everyone who can draw is an architect.", false], ["Marta cannot draw.", false], ["Only Marta can draw.", false]],
    explanation: "If every architect can draw and Marta is an architect, Marta can draw. The other statements do not follow.",
  },
  {
    text: "A rectangle is 8 m long and 5 m wide. What is its area?",
    choices: [["13 m²", false], ["26 m²", false], ["40 m²", true], ["80 m²", false]],
    explanation: "Area = length × width = 8 × 5 = 40 m².",
  },
  {
    text: "Solve for *x*: **3x − 7 = 11**",
    choices: [["x = 4", false], ["x = 6", true], ["x = 18", false], ["x = 3", false]],
    explanation: "3x = 18, so x = 6.",
  },
  {
    text: "Which of these numbers are prime? Select **all** that apply.",
    multiple: true,
    choices: [["2", true], ["9", false], ["11", true], ["15", false]],
    explanation: "2 and 11 have no divisors other than 1 and themselves. 9 = 3 × 3 and 15 = 3 × 5.",
  },
];

async function createCourse(opts: {
  slug: string;
  title: string;
  summary: string;
  programmeId?: string;
  year?: number;
  semester?: number;
  teacherId: string;
  sections: SectionSeed[];
}) {
  const course = await db.course.create({
    data: {
      slug: opts.slug,
      title: opts.title,
      summary: opts.summary,
      description: opts.summary,
      programmeId: opts.programmeId,
      year: opts.year,
      semester: opts.semester,
      isDemo: true,
      teachers: { create: { userId: opts.teacherId } },
      forums: {
        create: {
          slug: `course-${opts.slug}`,
          title: `${opts.title} Q&A`,
          description: `Questions and discussion about ${opts.title}.`,
          scope: "COURSE",
        },
      },
    },
  });
  for (const [si, section] of opts.sections.entries()) {
    const created = await db.section.create({ data: { courseId: course.id, title: section.title, position: si } });
    for (const [li, item] of section.items.entries()) {
      if (item.kind === "TEXT") {
        await db.lesson.create({
          data: {
            sectionId: created.id,
            title: item.title,
            body: lessonBody(item.title, opts.title),
            durationMinutes: 20,
            isFreePreview: item.free ?? false,
            position: li,
          },
        });
      } else {
        await db.lesson.create({
          data: {
            sectionId: created.id,
            kind: "QUIZ",
            title: item.title,
            body: "A short demo quiz. Answer every question, then submit to see your score and the explanations.",
            position: li,
            quiz: {
              create: {
                timeLimitMinutes: item.timeLimit,
                wrongPenalty: item.penalty ?? 0,
                passPercent: 60,
                questions: {
                  create: item.questions.map((q, qi) => ({
                    position: qi,
                    type: q.multiple ? "MULTIPLE" : "SINGLE",
                    text: q.text,
                    explanation: q.explanation,
                    choices: { create: q.choices.map(([text, isCorrect], ci) => ({ text, isCorrect, position: ci })) },
                  })),
                },
              },
            },
          },
        });
      }
    }
  }
  return course;
}

async function main() {
  // Remove earlier demo content, then rebuild it.
  await db.course.deleteMany({ where: { isDemo: true } });
  await db.user.deleteMany({ where: { email: { endsWith: "@polipath.test" } } });
  await db.thread.deleteMany({ where: { authorId: null } });

  const passwordHash = await bcrypt.hash("polipath123", 12);
  const admin = await db.user.create({ data: { name: "PoliPath Admin", email: "admin@polipath.test", passwordHash, roles: ["ADMIN", "TEACHER"] } });
  const teacher = await db.user.create({ data: { name: "Demo Teacher", email: "teacher@polipath.test", passwordHash, roles: ["TEACHER"] } });
  const moderator = await db.user.create({ data: { name: "Demo Moderator", email: "moderator@polipath.test", passwordHash, roles: ["STUDENT", "MODERATOR"] } });

  const arch = await db.programme.findUniqueOrThrow({ where: { slug: "architecture" } });

  const text = (title: string, free = false): ItemSeed => ({ kind: "TEXT", title, free });
  const degreeSections = (): SectionSeed[] => [
    { title: "Unit 1", items: [text("Introduction and course map", true), text("Key vocabulary")] },
    { title: "Unit 2", items: [text("Core methods"), text("Worked examples"), text("Common mistakes")] },
    {
      title: "Unit 3",
      items: [
        text("Exam practice"),
        { kind: "QUIZ", title: "Check your understanding", questions: sampleQuestions.slice(0, 3) },
        { kind: "QUIZ", title: "Timed mock test", timeLimit: 10, penalty: 0.25, questions: sampleQuestions },
      ],
    },
  ];

  const demoCourses = [
    { title: "Demo course A", year: 1, semester: 1, summary: "Placeholder for a first-year, first-semester course." },
    { title: "Demo course B", year: 1, semester: 1, summary: "Placeholder for a first-year, first-semester course." },
    { title: "Demo course C", year: 1, semester: 2, summary: "Placeholder for a first-year, second-semester course." },
    { title: "Demo course D", year: 2, semester: 1, summary: "Placeholder for a second-year course." },
    { title: "Demo course E", year: 2, semester: 2, summary: "Placeholder for a second-year course." },
    { title: "Demo course F", year: 3, semester: 1, summary: "Placeholder for a third-year course." },
  ];
  const courseIds: string[] = [];
  for (const c of demoCourses) {
    const course = await createCourse({
      ...c,
      slug: `demo-${c.title.toLowerCase().replace(/\s+/g, "-")}`,
      programmeId: arch.id,
      teacherId: teacher.id,
      sections: degreeSections(),
    });
    courseIds.push(course.id);
  }

  const student = await db.user.create({
    data: {
      name: "Demo Student",
      email: "student@polipath.test",
      passwordHash,
      programmeId: arch.id,
      yearOfStudy: 1,
      enrollments: { create: courseIds.slice(0, 3).map((courseId) => ({ courseId })) },
    },
  });
  const firstLessons = await db.lesson.findMany({
    where: { section: { courseId: courseIds[0] } },
    orderBy: [{ section: { position: "asc" } }, { position: "asc" }],
    take: 2,
  });
  for (const l of firstLessons) await db.lessonProgress.create({ data: { userId: student.id, lessonId: l.id } });

  const testsForum = await db.forum.findUniqueOrThrow({ where: { slug: "admission-tests" } });
  const thread = await db.thread.create({
    data: {
      forumId: testsForum.id,
      authorId: student.id,
      title: "How many hours a week should I study for the admission test?",
      posts: { create: [{ authorId: student.id, body: "I have about four months left. How many hours a week did you need, and which section should I start with?" }] },
    },
  });
  const reply = await db.post.create({
    data: {
      threadId: thread.id,
      authorId: admin.id,
      body: "Start with a full practice test to see where you stand, then put most of your time into your two weakest sections. A steady 6 to 8 hours a week usually beats cramming.",
    },
  });
  await db.post.create({ data: { threadId: thread.id, authorId: moderator.id, body: "Agree. Logic improved fastest for me once I timed every practice set." } });
  await db.thread.update({ where: { id: thread.id }, data: { acceptedPostId: reply.id, lastActivityAt: new Date() } });
  await db.postVote.create({ data: { userId: student.id, postId: reply.id } });

  const welcome = await db.forum.findUniqueOrThrow({ where: { slug: "introduce-yourself" } });
  await db.thread.create({
    data: {
      forumId: welcome.id,
      authorId: admin.id,
      title: "Welcome to the PoliPath community",
      pinned: true,
      posts: { create: [{ authorId: admin.id, body: "Welcome! Tell us where you are from, which programme you are aiming for, and one thing you want help with." }] },
    },
  });

  console.log("Demo data loaded. Accounts (password polipath123): admin@, teacher@, moderator@, student@polipath.test");
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
