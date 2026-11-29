import type { Metadata } from "next";
import { saveOnboarding } from "@/app/actions/profile";
import { AuthShell } from "@/components/auth/auth-shell";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Your programme" };

export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const user = await requireUser("/onboarding");
  const { error } = await searchParams;
  const universities = await db.university.findMany({
    orderBy: { name: "asc" },
    include: { programmes: { where: { published: true }, orderBy: { name: "asc" } } },
  });

  return (
    <AuthShell title={`Hi ${user.name.split(" ")[0]}!`} subtitle="Tell us what you study so we can set up your courses.">
      <form action={saveOnboarding} className="space-y-4">
        <div>
          <label htmlFor="programmeId" className="label">Programme</label>
          <select id="programmeId" name="programmeId" defaultValue={user.programmeId ?? ""} className="input">
            <option value="">I haven&apos;t chosen yet</option>
            {universities.map((u) => (
              <optgroup key={u.id} label={u.name}>
                {u.programmes.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="yearOfStudy" className="label">Where are you now?</label>
          <select id="yearOfStudy" name="yearOfStudy" defaultValue={String(user.yearOfStudy ?? 0)} className="input">
            <option value="0">Preparing for the entrance exam</option>
            <option value="1">Year 1</option>
            <option value="2">Year 2</option>
            <option value="3">Year 3</option>
          </select>
        </div>
        {error && <p className="text-sm text-brick">Something went wrong. Please try again.</p>}
        <button className="btn-primary w-full">Continue</button>
      </form>
    </AuthShell>
  );
}
