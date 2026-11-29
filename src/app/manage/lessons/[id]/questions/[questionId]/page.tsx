import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { QuestionForm } from "@/components/manage/question-form";
import { Card } from "@/components/ui";
import { db } from "@/lib/db";
import { requireLessonManager } from "@/lib/permissions";

export const metadata: Metadata = { title: "Edit question" };

export default async function EditQuestionPage({ params }: PageProps<"/manage/lessons/[id]/questions/[questionId]">) {
  const { id, questionId } = await params;
  const { courseId } = await requireLessonManager(id);
  const question = await db.question.findFirst({
    where: { id: questionId, quiz: { lessonId: id } },
    include: { choices: { orderBy: { position: "asc" }, select: { id: true, text: true, isCorrect: true } } },
  });
  if (!question) notFound();
  return (
    <>
      <Link href={`/manage/lessons/${id}#questions`} className="text-sm text-ink-2 hover:text-ink">← Back to the quiz</Link>
      <h1 className="mt-2 mb-6 font-serif text-3xl font-bold">Edit question</h1>
      <Card>
        <QuestionForm
          lessonId={id}
          courseId={courseId}
          questionId={question.id}
          values={{ type: question.type, text: question.text, explanation: question.explanation, points: question.points, choices: question.choices }}
        />
      </Card>
    </>
  );
}
