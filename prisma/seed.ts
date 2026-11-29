/**
 * Development seed data.
 *
 * Universities and programmes below were checked against the official
 * catalogues on 2026-11-29:
 *   https://www.polimi.it/en/education/laurea
 *   https://www.polimi.it/en/prospective-students/politecnico-programmes/new-undergraduate-programmes
 *   https://www.polito.it/en/education/bachelor-s-degree-programmes
 * Re-check against each year's call for applications before launch.
 *
 * Courses and lessons are DEMO content (isDemo = true): they show how the
 * platform works and are not the official study plans.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

type LessonSeed = { title: string; body: string; minutes?: number; free?: boolean; video?: string };
type SectionSeed = { title: string; lessons: LessonSeed[] };

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-");

function demoLesson(title: string, course: string, free = false): LessonSeed {
  return {
    title,
    minutes: 20,
    free,
    body: `# ${title}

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
`,
  };
}

function demoSections(course: string, parts: string[][]): SectionSeed[] {
  return parts.map((lessons, i) => ({
    title: `Unit ${i + 1}`,
    lessons: lessons.map((t, j) => demoLesson(t, course, i === 0 && j === 0)),
  }));
}

async function createCourse(opts: {
  title: string;
  summary: string;
  kind?: "DEGREE" | "ENTRANCE_PREP";
  programmeId?: string;
  year?: number;
  semester?: number;
  credits?: number;
  sections: SectionSeed[];
  teacherId?: string;
  slug?: string;
}) {
  const slug = opts.slug ?? slugify(opts.title);
  const course = await db.course.create({
    data: {
      slug,
      title: opts.title,
      summary: opts.summary,
      description: opts.summary,
      kind: opts.kind ?? "DEGREE",
      programmeId: opts.programmeId,
      year: opts.year,
      semester: opts.semester,
      credits: opts.credits,
      isDemo: true,
      teachers: opts.teacherId ? { create: { userId: opts.teacherId } } : undefined,
      forums: {
        create: {
          slug: `course-${slug}`,
          title: `${opts.title} Q&A`,
          description: `Questions and discussion about ${opts.title}.`,
          scope: "COURSE",
        },
      },
    },
  });
  for (const [si, section] of opts.sections.entries()) {
    await db.section.create({
      data: {
        courseId: course.id,
        title: section.title,
        position: si,
        lessons: {
          create: section.lessons.map((l, li) => ({
            slug: slugify(l.title),
            title: l.title,
            body: l.body,
            durationMinutes: l.minutes,
            isFreePreview: l.free ?? false,
            videoUrl: l.video,
            position: li,
          })),
        },
      },
    });
  }
  return course;
}

async function main() {
  // Start from a clean slate (development only).
  await db.postVote.deleteMany();
  await db.post.deleteMany();
  await db.thread.deleteMany();
  await db.forum.deleteMany();
  await db.lessonProgress.deleteMany();
  await db.attachment.deleteMany();
  await db.lesson.deleteMany();
  await db.section.deleteMany();
  await db.enrollment.deleteMany();
  await db.courseTeacher.deleteMany();
  await db.course.deleteMany();
  await db.session.deleteMany();
  await db.user.deleteMany();
  await db.programme.deleteMany();
  await db.university.deleteMany();

  // ---- People (demo accounts, development only) ----
  const passwordHash = await bcrypt.hash("polipath123", 12);
  const admin = await db.user.create({
    data: { name: "PoliPath Admin", email: "admin@polipath.test", passwordHash, roles: ["ADMIN", "TEACHER"] },
  });
  const teacher = await db.user.create({
    data: { name: "Demo Teacher", email: "teacher@polipath.test", passwordHash, roles: ["TEACHER"] },
  });
  const moderator = await db.user.create({
    data: { name: "Demo Moderator", email: "moderator@polipath.test", passwordHash, roles: ["STUDENT", "MODERATOR"] },
  });

  // ---- Universities ----
  const polimi = await db.university.create({
    data: { slug: "polimi", name: "Politecnico di Milano", shortName: "Polimi", city: "Milan", website: "https://www.polimi.it" },
  });
  const polito = await db.university.create({
    data: { slug: "polito", name: "Politecnico di Torino", shortName: "PoliTo", city: "Turin", website: "https://www.polito.it" },
  });

  const polimiCatalogue = "https://www.polimi.it/en/education/laurea";
  const politoCatalogue = "https://www.polito.it/en/education/bachelor-s-degree-programmes";

  const programmeData = [
    {
      slug: "polimi-architectural-design",
      name: "Architectural Design",
      universityId: polimi.id,
      language: "MIXED" as const,
      campus: "Milano",
      admissionTest: "ARCHED",
      officialUrl: polimiCatalogue,
      description: "Listed by Polimi as taught in Italian and English (\"ITA-ENG\").",
    },
    {
      slug: "polimi-engineering-science",
      name: "Engineering Science",
      universityId: polimi.id,
      language: "ENGLISH" as const,
      campus: "Milano Leonardo and Milano Bovisa",
      officialUrl: polimiCatalogue,
      description: "New bachelor taught in English, starting in 2026/27.",
    },
    {
      slug: "polimi-industrial-engineering",
      name: "Industrial Engineering",
      universityId: polimi.id,
      language: "ENGLISH" as const,
      campus: "Piacenza",
      officialUrl: polimiCatalogue,
      description: "New bachelor taught in English, starting in 2026/27.",
    },
    {
      slug: "polimi-process-engineering",
      name: "Process Engineering",
      universityId: polimi.id,
      language: "ENGLISH" as const,
      campus: "Cremona",
      officialUrl: polimiCatalogue,
      description: "New bachelor taught in English, starting in 2026/27.",
    },
    {
      slug: "polimi-interaction-design",
      name: "Interaction Design",
      universityId: polimi.id,
      language: "ENGLISH" as const,
      campus: "Lecco",
      officialUrl: polimiCatalogue,
      description: "Tagged as taught in English in the Polimi catalogue.",
    },
    {
      slug: "polito-architecture",
      name: "Architecture",
      universityId: polito.id,
      language: "MIXED" as const,
      campus: "Torino",
      admissionTest: "TIL-A",
      officialUrl: politoCatalogue,
      description: "Listed by PoliTo as taught in Italian and English.",
    },
    {
      slug: "polito-civil-and-environmental-engineering",
      name: "Civil and Environmental Engineering",
      universityId: polito.id,
      language: "ENGLISH" as const,
      campus: "Torino",
      officialUrl: politoCatalogue,
      description: "Taught in English.",
    },
    {
      slug: "polito-electronic-and-communications-engineering",
      name: "Electronic and Communications Engineering",
      universityId: polito.id,
      language: "ENGLISH" as const,
      campus: "Torino",
      officialUrl: politoCatalogue,
      description: "Taught in English.",
    },
    {
      slug: "polito-food-tech-for-ecological-transition",
      name: "Food Tech for Ecological Transition",
      universityId: polito.id,
      language: "ENGLISH" as const,
      campus: "Torino and Pollenzo",
      officialUrl: politoCatalogue,
      description: "Taught in English, in Torino and Pollenzo.",
    },
  ];

  const programmes: Record<string, { id: string; name: string }> = {};
  for (const p of programmeData) {
    const created = await db.programme.create({
      data: {
        ...p,
        forums: {
          create: {
            slug: `programme-${p.slug}`,
            title: `${p.name} community`,
            description: `For everyone studying ${p.name}, all years.`,
            scope: "PROGRAMME",
          },
        },
      },
    });
    programmes[p.slug] = created;
  }

  // ---- Demo degree courses: Polimi Architectural Design, years 1 to 3 ----
  const arch = programmes["polimi-architectural-design"];
  const archCourses: { title: string; year: number; semester: number; summary: string }[] = [
    { title: "Architectural Drawing and Representation", year: 1, semester: 1, summary: "Orthographic projection, axonometry, perspective and freehand sketching." },
    { title: "Mathematics for Architecture", year: 1, semester: 1, summary: "Functions, geometry and the calculus you need for structures." },
    { title: "History of Architecture 1", year: 1, semester: 2, summary: "From antiquity to the Renaissance, with the buildings that shaped Europe." },
    { title: "Architectural Design Studio 1", year: 1, semester: 2, summary: "Your first design studio: space, light and the human scale." },
    { title: "Structural Mechanics", year: 2, semester: 1, summary: "Forces, equilibrium, beams and how buildings stand up." },
    { title: "Building Technology", year: 2, semester: 1, summary: "Materials, walls, roofs and how a building is put together." },
    { title: "Architectural Design Studio 2", year: 2, semester: 2, summary: "Housing and public space at the neighbourhood scale." },
    { title: "Urban Planning", year: 3, semester: 1, summary: "How cities are planned, regulated and changed." },
    { title: "Environmental Design and Sustainability", year: 3, semester: 1, summary: "Energy, comfort and climate-aware design." },
    { title: "Final Design Studio", year: 3, semester: 2, summary: "A complete project that brings the three years together." },
  ];
  const archCourseIds: string[] = [];
  for (const c of archCourses) {
    const course = await createCourse({
      ...c,
      slug: `demo-${slugify(c.title)}`,
      programmeId: arch.id,
      credits: 8,
      teacherId: teacher.id,
      sections: demoSections(c.title, [
        ["Introduction and course map", "Key vocabulary"],
        ["Core methods", "Worked examples", "Common mistakes"],
        ["Exam practice"],
      ]),
    });
    archCourseIds.push(course.id);
  }

  // ---- Entrance-exam preparation ----
  const prepSubjects = (test: string): SectionSeed[] => [
    { title: "Start here", lessons: [demoLesson(`How the ${test} works`, `${test} preparation`, true), demoLesson("Study plan and timing strategy", `${test} preparation`, true)] },
    { title: "Logic", lessons: [demoLesson("Logical reasoning question types", `${test} preparation`), demoLesson("Sequences and patterns", `${test} preparation`)] },
    { title: "Reading comprehension", lessons: [demoLesson("Reading a text under time pressure", `${test} preparation`), demoLesson("Inference questions", `${test} preparation`)] },
    { title: "General culture and history", lessons: [demoLesson("Art and architecture history essentials", `${test} preparation`), demoLesson("Twentieth-century culture", `${test} preparation`)] },
    { title: "Drawing and representation", lessons: [demoLesson("Projections and 3D views", `${test} preparation`), demoLesson("Spatial reasoning", `${test} preparation`)] },
    { title: "Mathematics and physics", lessons: [demoLesson("Algebra and geometry refresher", `${test} preparation`), demoLesson("Mechanics basics", `${test} preparation`)] },
  ];
  const arched = await createCourse({
    title: "ARCHED preparation",
    slug: "arched-preparation",
    kind: "ENTRANCE_PREP",
    summary: "Prepare for ARCHED, the Politecnico di Milano architecture admission test, in English.",
    teacherId: admin.id,
    sections: prepSubjects("ARCHED"),
  });
  await createCourse({
    title: "TIL-A preparation",
    slug: "til-a-preparation",
    kind: "ENTRANCE_PREP",
    summary: "Prepare for TIL-A, the Politecnico di Torino architecture admission test, in English.",
    teacherId: admin.id,
    sections: prepSubjects("TIL-A"),
  });

  // ---- General forums ----
  const general = [
    { slug: "entrance-exams", title: "Entrance exams", description: "ARCHED, TIL-A, TIL-I and the other admission tests: dates, scores and study tips." },
    { slug: "introduce-yourself", title: "Introduce yourself", description: "New here? Say hello and tell us what you are studying." },
    { slug: "housing-and-city-life", title: "Housing and city life", description: "Finding a room, transport and everyday life in Milan and Turin." },
    { slug: "visas-documents-erasmus", title: "Visas, documents and Erasmus", description: "Student visas, residence permits, codice fiscale and exchange programmes." },
  ];
  for (const [i, f] of general.entries()) {
    await db.forum.create({ data: { ...f, scope: "GENERAL", position: i } });
  }

  // ---- A demo student with progress and a few forum posts ----
  const student = await db.user.create({
    data: {
      name: "Demo Student",
      email: "student@polipath.test",
      passwordHash,
      programmeId: arch.id,
      yearOfStudy: 1,
      enrollments: { create: [...archCourseIds.slice(0, 4), arched.id].map((courseId) => ({ courseId })) },
    },
  });
  const firstLessons = await db.lesson.findMany({
    where: { section: { courseId: archCourseIds[0] } },
    orderBy: [{ section: { position: "asc" } }, { position: "asc" }],
    take: 2,
  });
  for (const l of firstLessons) {
    await db.lessonProgress.create({ data: { userId: student.id, lessonId: l.id } });
  }

  const examForum = await db.forum.findUniqueOrThrow({ where: { slug: "entrance-exams" } });
  const t1 = await db.thread.create({
    data: {
      forumId: examForum.id,
      authorId: student.id,
      title: "How many hours a week should I study for ARCHED?",
      posts: {
        create: [
          { authorId: student.id, body: "I have about four months left. How many hours a week did you need, and which section should I start with?" },
        ],
      },
    },
  });
  const reply = await db.post.create({
    data: {
      threadId: t1.id,
      authorId: admin.id,
      body: "Start with a full practice test to see where you stand, then put most of your time into your two weakest sections. A steady 6 to 8 hours a week usually beats cramming.",
    },
  });
  await db.post.create({
    data: { threadId: t1.id, authorId: moderator.id, body: "Agree. Logic improved fastest for me once I timed every practice set." },
  });
  await db.thread.update({ where: { id: t1.id }, data: { acceptedPostId: reply.id, lastActivityAt: new Date() } });
  await db.postVote.create({ data: { userId: student.id, postId: reply.id } });

  const welcome = await db.forum.findUniqueOrThrow({ where: { slug: "introduce-yourself" } });
  await db.thread.create({
    data: {
      forumId: welcome.id,
      authorId: admin.id,
      title: "Welcome to the PoliPath community",
      pinned: true,
      posts: {
        create: [
          { authorId: admin.id, body: "Welcome! Tell us where you are from, which programme you are aiming for, and one thing you want help with." },
        ],
      },
    },
  });

  console.log("Seeded: 2 universities, %d programmes, demo courses and forums.", programmeData.length);
  console.log("Demo accounts (password polipath123): admin@, teacher@, moderator@, student@polipath.test");
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
