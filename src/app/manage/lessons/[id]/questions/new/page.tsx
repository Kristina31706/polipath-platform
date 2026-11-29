import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { QuestionForm } from "@/components/manage/question-form";
import { Card } from "@/components/ui";
import { requireLessonManager } from "@/lib/permissions";

export const metadata: Metadata = { title: "New question" };

export default async function NewQuestionPage({ params }: PageProps<"/manage/lessons/[id]/questions/new">) {
  const { id } = await params;
  const { courseId, lesson } = await requireLessonManager(id);
  if (lesson.kind !== "QUIZ") notFound();
  return (
    <>
      <Link href={`/manage/lessons/${id}#questions`} className="text-sm text-ink-2 hover:text-ink">← Back to the quiz</Link>
      <h1 className="mt-2 mb-6 font-serif text-3xl font-bold">New question</h1>
      <Card><QuestionForm lessonId={id} courseId={courseId} questionId={null} /></Card>
    </>
  );
}
