import type { Metadata } from "next";
import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "About", description: "What PoliPath is and who it is for." };

const points = [
  ["Courses by year", "Find your programme, pick your year and follow the courses you are taking, lesson by lesson.", "/programmes", "Browse programmes"],
  ["Quizzes", "Check what you have understood, with timed tests and instant results.", "/programmes", "Find a course"],
  ["Forums", "Ask questions and help others, in your programme, in each course, or about life in Turin.", "/forums", "Open the forums"],
  ["Teach", "Did well in a course? Apply to teach it and help the students who come after you.", "/teach", "Apply to teach"],
] as const;

export default function AboutPage() {
  return (
    <>
      <PageHeader eyebrow="About" title="Study help for international students in Turin">
        PoliPath is a learning platform, in English, for bachelor students at Politecnico di Torino.
      </PageHeader>
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="grid gap-4 sm:grid-cols-2">
          {points.map(([title, text, href, label]) => (
            <Card key={title} className="flex flex-col">
              <h2 className="font-serif text-xl font-bold">{title}</h2>
              <p className="mt-2 mb-4 text-ink-2">{text}</p>
              <Link href={href} className="mt-auto text-sm font-semibold text-brick">{label} →</Link>
            </Card>
          ))}
        </div>
        <Card className="mt-6">
          <h2 className="font-serif text-xl font-bold">Independent</h2>
          <p className="mt-2 text-ink-2">
            PoliPath is not part of Politecnico di Torino and is not endorsed by it. Official information about programmes, exams and
            deadlines always comes from the university. The material here is study help made by students and teachers.
          </p>
        </Card>
        <p className="mt-8 text-ink-2">
          Not at university yet? See <Link href="/entrance-exams" className="underline underline-offset-2">entrance exam preparation</Link>.
          Questions? <Link href="/contact" className="underline underline-offset-2">Write to us</Link>.
        </p>
      </div>
    </>
  );
}
