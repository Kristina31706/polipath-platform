/**
 * Base data for every installation: the university, its programmes and the
 * general forums. Safe to run again at any time (it only adds what is missing
 * and never deletes anything).
 *
 * Programme names, languages and links were checked against the official
 * Politecnico di Torino catalogue on 2026-11-29:
 *   https://www.polito.it/en/education/bachelor-s-degree-programmes
 * Only programmes listed there with English as a programme language are
 * included. Check the catalogue again each year; programmes can be edited in
 * the admin panel.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const CATALOGUE = "https://www.polito.it/en/education/bachelor-s-degree-programmes";

const programmes: {
  slug: string;
  name: string;
  language: "ENGLISH" | "MIXED";
  campus: string;
  officialUrl: string;
}[] = [
  { slug: "architecture", name: "Architecture", language: "MIXED", campus: "Architecture, Design and Planning Campus", officialUrl: `${CATALOGUE}/architecture` },
  { slug: "automotive-engineering", name: "Automotive Engineering", language: "MIXED", campus: "Engineering Campus", officialUrl: `${CATALOGUE}/automotive-engineering` },
  { slug: "civil-and-environmental-engineering", name: "Civil and Environmental Engineering", language: "ENGLISH", campus: "Engineering Campus", officialUrl: `${CATALOGUE}/civil-and-environmental-engineering` },
  { slug: "computer-engineering", name: "Computer Engineering", language: "MIXED", campus: "Engineering Campus", officialUrl: `${CATALOGUE}/computer-engineering` },
  { slug: "electronic-and-communications-engineering", name: "Electronic and Communications Engineering", language: "ENGLISH", campus: "Engineering Campus", officialUrl: `${CATALOGUE}/electronic-and-communications-engineering` },
  { slug: "food-tech-for-ecological-transition", name: "Food Tech for Ecological Transition", language: "ENGLISH", campus: "Torino and Pollenzo", officialUrl: "https://www.unisg.it/course/laurea-triennale-in-food-tech-for-ecological-transition/" },
  { slug: "mechanical-engineering", name: "Mechanical Engineering", language: "MIXED", campus: "Engineering Campus", officialUrl: `${CATALOGUE}/mechanical-engineering` },
];

const generalForums = [
  { slug: "admission-tests", title: "Admission tests", description: "Admission tests for Politecnico di Torino: dates, scores and study tips." },
  { slug: "introduce-yourself", title: "Introduce yourself", description: "New here? Say hello and tell us what you are studying." },
  { slug: "housing-and-city-life", title: "Housing and life in Turin", description: "Finding a room, transport and everyday life in Turin." },
  { slug: "visas-and-documents", title: "Visas, documents and Erasmus", description: "Student visas, residence permits, codice fiscale and exchange programmes." },
];

async function main() {
  const polito = await db.university.upsert({
    where: { slug: "polito" },
    update: {},
    create: {
      slug: "polito",
      name: "Politecnico di Torino",
      shortName: "PoliTo",
      city: "Turin",
      website: "https://www.polito.it",
    },
  });

  for (const p of programmes) {
    const existing = await db.programme.findUnique({ where: { slug: p.slug } });
    if (existing) continue;
    await db.programme.create({
      data: {
        ...p,
        universityId: polito.id,
        description:
          p.language === "ENGLISH"
            ? "Listed in the official catalogue as taught in English."
            : "Listed in the official catalogue as taught in Italian and English.",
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
  }

  for (const [position, f] of generalForums.entries()) {
    await db.forum.upsert({ where: { slug: f.slug }, update: {}, create: { ...f, scope: "GENERAL", position } });
  }

  console.log("Base data ready: Politecnico di Torino, %d programmes, %d general forums.", programmes.length, generalForums.length);
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
