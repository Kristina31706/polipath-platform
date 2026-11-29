import type { Metadata } from "next";
import Link from "next/link";
import { decideApplication } from "@/app/actions/site";
import { ConfirmButton } from "@/components/manage/confirm-button";
import { Badge, Card } from "@/components/ui";
import { db } from "@/lib/db";
import { timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "Applications" };

export default async function AdminApplicationsPage() {
  const applications = await db.teacherApplication.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 200,
    include: { user: { select: { id: true, name: true, email: true, programme: { select: { name: true } }, yearOfStudy: true } } },
  });
  return (
    <>
      <h1 className="font-serif text-4xl font-bold">Applications to teach</h1>
      <p className="mt-2 text-ink-2">
        Accepting gives the person the Teacher role and emails them. Then add them to a course on that course’s page under “Teachers”.
      </p>
      <div className="mt-6 space-y-4">
        {applications.length === 0 && <Card><p className="text-ink-2">No applications yet.</p></Card>}
        {applications.map((a) => (
          <Card key={a.id} className={a.status === "PENDING" ? "" : "opacity-70"}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-serif text-lg font-bold">
                  <Link href={`/admin/users/${a.user.id}`} className="hover:underline">{a.user.name}</Link>
                </p>
                <p className="text-sm text-ink-2">
                  <a href={`mailto:${a.user.email}`} className="underline underline-offset-2">{a.user.email}</a>
                  {a.user.programme && ` · ${a.user.programme.name}`}{a.user.yearOfStudy ? `, year ${a.user.yearOfStudy}` : ""} · {timeAgo(a.createdAt)}
                </p>
              </div>
              <Badge tone={a.status === "APPROVED" ? "ok" : a.status === "REJECTED" ? "neutral" : "brick"}>
                {a.status === "APPROVED" ? "Accepted" : a.status === "REJECTED" ? "Not accepted" : "New"}
              </Badge>
            </div>
            <dl className="mt-3 space-y-3 text-sm">
              <div><dt className="font-semibold">Could teach</dt><dd className="break-words">{a.subjects}</dd></div>
              <div><dt className="font-semibold">Studies and experience</dt><dd className="whitespace-pre-wrap break-words">{a.background}</dd></div>
              <div><dt className="font-semibold">Why</dt><dd className="whitespace-pre-wrap break-words">{a.motivation}</dd></div>
            </dl>
            {a.status === "PENDING" && (
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <form action={decideApplication.bind(null, a.id, true)}><button className="btn-primary">Accept as teacher</button></form>
                <form action={decideApplication.bind(null, a.id, false)}>
                  <ConfirmButton message="Decline this application? The person will be told by email.">Decline</ConfirmButton>
                </form>
              </div>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
