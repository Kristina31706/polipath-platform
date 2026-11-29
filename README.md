# PoliPath platform

A stand-alone learning platform for students of the English-taught bachelor programmes at Politecnico di Torino: courses for year 1, 2 and 3 of each programme, with lessons, materials, quizzes and forums. It works like a small Moodle and is built for about 1,000 students.

Structure: **Programme > Year > Course > Section > Lesson or Quiz**. Forums exist at three levels: general, programme and course.

## What it does

- **Students** create their own account, pick a programme and year, enrol in courses, read lessons, download materials, take quizzes, track progress and use the forums.
- **Teachers** (menu "Teach") build courses in the browser: sections, lessons with formatted text, images, uploaded files and videos, quizzes with single or multiple choice questions, time limits, attempt limits, pass mark and penalty for wrong answers. They see enrolled students and quiz results.
- **Moderators** handle reported posts, pin, lock and hide.
- **Everyone**: forgotten-password links and email confirmation by email, contact form, "Teach with us" application, privacy policy, terms of use and cookie pages, data download and account deletion.
- **Admins** (menu "Admin") manage users and roles, reset passwords, suspend accounts, edit programmes and forums, read contact messages, decide teaching applications, edit the legal pages and owner details, and set the link on the "Entrance exams" page.

## Putting it online

See [docs/DEPLOY.md](docs/DEPLOY.md). One server runs everything with Docker: the website, PostgreSQL, uploaded files and automatic HTTPS.

## Stack

- [Next.js](https://nextjs.org) (App Router) with TypeScript and Tailwind CSS
- PostgreSQL through [Prisma](https://www.prisma.io) 7 (driver adapter `@prisma/adapter-pg`)
- Email and password sign-in with database sessions (bcrypt hashes; the cookie holds a random token, the database stores only its SHA-256 hash)
- Uploaded files on the server's disk (`UPLOAD_DIR`)

## Run it locally

Requirements: Node.js 22 or newer, PostgreSQL 14 or newer.

```bash
cp .env.example .env          # then set DATABASE_URL
npm install                   # also generates the Prisma client
npm run db:deploy             # creates the tables
npm run db:seed               # PoliTo, its programmes and the general forums
npm run db:seed:demo          # optional: demo accounts, demo courses and quizzes
npm run dev                   # http://localhost:3000
```

Demo accounts after `db:seed:demo` (password `polipath123`, development only, refused in production):
`admin@polipath.test`, `teacher@polipath.test`, `moderator@polipath.test`, `student@polipath.test`.

## Content accuracy

The programmes in `prisma/seed.ts` were checked against the official PoliTo catalogue on 2026-11-29 (links in the file). Programmes can be edited in Admin > Programmes; re-check them against the university's pages each year. Demo courses are labelled as demo on the site.

## Useful scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run typecheck` | Route types + TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (quiz grading, slugs) |
| `npm run db:migrate` | Create and apply a migration in development |
| `npm run db:deploy` | Apply migrations |
| `npm run db:seed` | Base data (safe to run again) |
| `npm run db:seed:demo` | Demo data (development only) |
| `npm run admin:create` | Create the first admin, or make an account admin |
