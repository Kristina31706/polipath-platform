import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireLessonManager } from "@/lib/permissions";
import { formatScore } from "@/lib/quiz";

export const metadata: Metadata = { title: "Quiz results" };

export default async function QuizResultsPage({ params }: PageProps<"/manage/lessons/[id]/results">) {
  const { id } = await params;
  await requireLessonManager(id);
  const quiz = await db.quiz.findUnique({
    where: { lessonId: id },
    include: {
      lesson: { select: { title: true } },
      attempts: { where: { submittedAt: { not: null } }, orderBy: { submittedAt: "desc" }, take: 500, include: { user: { select: { name: true, email: true } } } },
    },
  });
  if (!quiz) notFound();
  const percents = quiz.attempts.filter((a) => a.maxScore).map((a) => ((a.score ?? 0) / a.maxScore!) * 100);
  const average = percents.length ? Math.round(percents.reduce((a, b) => a + b, 0) / percents.length) : null;
  const passRate = quiz.attempts.length ? Math.round((quiz.attempts.filter((a) => a.passed).length / quiz.attempts.length) * 100) : null;

  return (
    <>
      <Link href={`/manage/lessons/${id}`} className="text-sm text-ink-2 hover:text-ink">← {quiz.lesson.title}</Link>
      <h1 className="mt-2 font-serif text-3xl font-bold">Quiz results</h1>
      <p className="mt-1 mb-6 text-ink-2">
        {quiz.attempts.length} submitted attempt{quiz.attempts.length === 1 ? "" : "s"}
        {average !== null && ` · average ${average}% · ${passRate}% passed`}
      </p>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-paper-2/60 text-ink-2">
            <tr><th className="px-4 py-2 font-medium">Student</th><th className="px-4 py-2 font-medium">Date</th><th className="px-4 py-2 font-medium">Score</th><th className="px-4 py-2 font-medium">Result</th><th className="px-4 py-2" /></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {quiz.attempts.length === 0 && <tr><td colSpan={5} className="px-4 py-4 text-ink-2">Nobody has submitted this quiz yet.</td></tr>}
            {quiz.attempts.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-2"><span className="font-medium">{a.user.name}</span> <span className="text-ink-2">{a.user.email}</span></td>
                <td className="px-4 py-2 text-ink-2">{formatDate(a.submittedAt!)}</td>
                <td className="px-4 py-2">{formatScore(a.score)} / {formatScore(a.maxScore)}</td>
                <td className="px-4 py-2">{a.passed ? <Badge tone="ok">Passed</Badge> : <Badge tone="brick">Not passed</Badge>}</td>
                <td className="px-4 py-2"><Link href={`/attempts/${a.id}`} className="underline underline-offset-2">Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
