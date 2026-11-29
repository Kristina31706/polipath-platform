import type { Metadata } from "next";
import Link from "next/link";
import { saveSettings } from "@/app/actions/admin";
import { SettingsForm } from "@/components/admin/forms";
import { Card } from "@/components/ui";
import { db } from "@/lib/db";
import { getSetting } from "@/lib/settings";

export const metadata: Metadata = { title: "Admin" };

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

export default async function AdminPage() {
  const weekAgo = daysAgo(7);
  const [users, newUsers, courses, published, threads, attempts, reports, prepUrl, messages, applications] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { createdAt: { gte: weekAgo } } }),
    db.course.count(),
    db.course.count({ where: { published: true } }),
    db.thread.count(),
    db.quizAttempt.count({ where: { submittedAt: { not: null } } }),
    db.report.count({ where: { resolvedAt: null } }),
    getSetting("prepUrl"),
    db.contactMessage.count({ where: { handledAt: null } }),
    db.teacherApplication.count({ where: { status: "PENDING" } }),
  ]);
  const stats = [
    ["Users", users, `${newUsers} new this week`, "/admin/users"],
    ["Courses", courses, `${published} published`, "/manage"],
    ["Forum threads", threads, "", "/forums"],
    ["Quizzes taken", attempts, "", "/manage"],
    ["Open reports", reports, reports ? "Needs your attention" : "Nothing to review", "/moderation"],
    ["New messages", messages, messages ? "Waiting for an answer" : "Nothing new", "/admin/messages"],
    ["Applications", applications, applications ? "Waiting for your decision" : "Nothing new", "/admin/applications"],
  ] as const;

  return (
    <>
      <h1 className="font-serif text-4xl font-bold">Overview</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, value, note, href]) => (
          <Link key={label} href={href}>
            <Card className="h-full hover:border-ink-2">
              <p className="text-sm text-ink-2">{label}</p>
              <p className="mt-1 font-serif text-4xl font-bold">{value}</p>
              <p className="mt-1 text-xs text-ink-2">{note}</p>
            </Card>
          </Link>
        ))}
      </div>

      <h2 className="mt-10 mb-3 font-serif text-2xl font-bold">Site settings</h2>
      <Card><SettingsForm action={saveSettings} prepUrl={prepUrl ?? ""} /></Card>
    </>
  );
}
