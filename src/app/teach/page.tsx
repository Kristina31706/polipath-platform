import type { Metadata } from "next";
import Link from "next/link";
import { ApplicationForm } from "@/components/site-forms";
import { Badge, Card, PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { getCurrentUser, hasRole } from "@/lib/session";

export const metadata: Metadata = {
  title: "Teach with us",
  description: "Apply to teach a course on PoliPath and help other students at Politecnico di Torino.",
};

export default async function TeachPage() {
  const user = await getCurrentUser();
  const isTeacher = hasRole(user, "TEACHER", "ADMIN");
  const applications = user
    ? await db.teacherApplication.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 })
    : [];
  const pending = applications.some((a) => a.status === "PENDING");
  return (
    <>
      <PageHeader eyebrow="Teach with us" title="Did well in a course? Help others pass it">
        PoliPath courses are made by students and graduates who know the exams. Apply here and tell us what you could teach.
      </PageHeader>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-10">
        <Card>
          <h2 className="font-serif text-2xl font-bold">How it works</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-ink-2">
            <li>Create a free account and send the application below.</li>
            <li>We read it and answer by email.</li>
            <li>If you are accepted, a “Teach” area appears in your menu where you build lessons, upload materials and write quizzes.</li>
          </ol>
        </Card>

        {applications.length > 0 && (
          <Card>
            <h2 className="font-serif text-xl font-bold">Your applications</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {applications.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>{a.subjects} <span className="text-ink-2">· sent {formatDate(a.createdAt)}</span></span>
                  <Badge tone={a.status === "APPROVED" ? "ok" : a.status === "REJECTED" ? "neutral" : "sky"}>
                    {a.status === "APPROVED" ? "Accepted" : a.status === "REJECTED" ? "Not accepted" : "Waiting for an answer"}
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card>
          {!user ? (
            <>
              <p className="text-ink-2">You need an account to apply, so we know who you are and can give you access.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/signup?next=/teach" className="btn-primary">Create a free account</Link>
                <Link href="/login?next=/teach" className="btn-ghost">Sign in</Link>
              </div>
            </>
          ) : isTeacher ? (
            <>
              <p className="text-ink-2">You are already a teacher.</p>
              <Link href="/manage" className="btn-primary mt-4">Open the teaching area</Link>
            </>
          ) : pending ? (
            <p className="text-ink-2">Your application is with us. We will answer by email.</p>
          ) : (
            <>
              <h2 className="mb-4 font-serif text-2xl font-bold">Application</h2>
              <ApplicationForm />
            </>
          )}
        </Card>
      </div>
    </>
  );
}
