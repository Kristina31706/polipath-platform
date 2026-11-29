import type { Metadata } from "next";
import Link from "next/link";
import { createCourse } from "@/app/actions/manage";
import { CourseForm } from "@/components/manage/forms";
import { Card } from "@/components/ui";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "New course" };

export default async function NewCoursePage() {
  const programmes = await db.programme.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <Link href="/manage" className="text-sm text-ink-2 hover:text-ink">← Courses</Link>
      <h1 className="mt-2 mb-6 font-serif text-3xl font-bold">New course</h1>
      <Card>
        <CourseForm action={createCourse} programmes={programmes} submitLabel="Create course" />
        <p className="mt-4 text-sm text-ink-2">The course starts hidden. Add lessons, then tick “Published” when it is ready.</p>
      </Card>
    </>
  );
}
