"use server";

import { redirect } from "next/navigation";
import * as z from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

const OnboardingSchema = z.object({
  programmeId: z.string().min(1).optional(),
  yearOfStudy: z.coerce.number().int().min(0).max(3),
});

/** Saves the student's programme and year, and enrols them in that year's courses. */
export async function saveOnboarding(formData: FormData) {
  const user = await requireUser();
  const parsed = OnboardingSchema.safeParse({
    programmeId: formData.get("programmeId") || undefined,
    yearOfStudy: formData.get("yearOfStudy") ?? 0,
  });
  if (!parsed.success) redirect("/onboarding?error=1");

  const { programmeId, yearOfStudy } = parsed.data;
  // Year 0 means "not enrolled yet, preparing for the entrance exam".
  const year = yearOfStudy === 0 ? null : yearOfStudy;
  if (programmeId && !(await db.programme.findUnique({ where: { id: programmeId }, select: { id: true } }))) {
    redirect("/onboarding?error=1");
  }

  await db.user.update({ where: { id: user.id }, data: { programmeId: programmeId ?? null, yearOfStudy: year } });

  if (programmeId && year) {
    const courses = await db.course.findMany({ where: { programmeId, year, published: true }, select: { id: true } });
    await db.enrollment.createMany({
      data: courses.map((c) => ({ userId: user.id, courseId: c.id })),
      skipDuplicates: true,
    });
  }
  redirect(year ? "/dashboard" : "/entrance-exams");
}
