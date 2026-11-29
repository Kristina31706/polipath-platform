# PoliPath platform

A learning platform for students of the English-taught bachelor programmes at Politecnico di Milano (Polimi) and Politecnico di Torino (PoliTo): entrance-exam preparation, then courses for year 1, 2 and 3 of each programme, plus forums.

Structure: **University > Programme > Year > Course > Section > Lesson**. Forums attach at three levels: general, programme and course.

## Stack

- [Next.js](https://nextjs.org) (App Router) with TypeScript and Tailwind CSS
- PostgreSQL through [Prisma](https://www.prisma.io) 7 (driver adapter `@prisma/adapter-pg`)
- Email and password sign-in with database sessions (bcrypt hashes; the cookie holds a random token, the database stores only its SHA-256 hash)

## Run it locally

Requirements: Node.js 20 or newer, PostgreSQL 14 or newer.

```bash
cp .env.example .env          # then set DATABASE_URL
npm install                   # also generates the Prisma client
npm run db:migrate            # creates the tables
npm run db:seed               # loads universities, programmes and demo content
npm run dev                   # http://localhost:3000
```

Demo accounts after seeding (password `polipath123`, development only):
`admin@polipath.test`, `teacher@polipath.test`, `moderator@polipath.test`, `student@polipath.test`.

## Content accuracy

Universities and programmes in `prisma/seed.ts` were checked against the official catalogues on 2026-11-29 (links in the file). Courses and lessons are **demo content** (`isDemo = true`) and are labelled as such on the site until real material replaces them.

## Useful scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run typecheck` | Route types + TypeScript check |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Create and apply a migration in development |
| `npm run db:deploy` | Apply migrations in production |
| `npm run db:seed` | Reset and load demo data (development only) |
