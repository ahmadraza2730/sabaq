import type { Metadata } from "next";
import { GpaTools } from "@/components/GpaTools";
import { GRADES } from "@/lib/grades";
import { listProgramRoadmap } from "@/lib/data";
import { isProgram } from "@/lib/fast";
import { getSession } from "@/lib/supabase/server";
import { parseCredits } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "GPA and CGPA calculator for FAST",
  description: "Semester GPA, CGPA, target CGPA and the marks you need in the final, on FAST-NUCES's grading scale.",
};

export default async function GpaPage() {
  const session = await getSession();
  const profile = session?.profile;
  let starter: { name: string; credits: number }[] = [];
  if (profile && isProgram(profile.program) && profile.current_semester) {
    const roadmap = await listProgramRoadmap(profile.program);
    for (const c of roadmap.filter((x) => x.semester === profile.current_semester)) {
      const [theory, lab] = parseCredits(c.credit_hours);
      if (theory > 0) starter.push({ name: `${c.code} ${c.title}`, credits: theory });
      if (lab > 0) starter.push({ name: `${c.title} Lab`, credits: lab });
    }
  }
  starter = starter.slice(0, 12);

  return (
    <div className="pt-10">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
        GPA <span className="ink-gradient">calculator</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">
        Your semester GPA, your CGPA, the GPA you need to reach a target, and what you need in the final, on
        FAST&apos;s grading scale.
        {starter.length > 0 && <> Your semester {profile?.current_semester} courses are filled in.</>}
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_16rem] lg:items-start">
        <GpaTools starter={starter} />
        <aside className="sheet sheet-tight p-4 pl-6 text-sm lg:sticky lg:top-20">
          <h2 className="font-display text-lg font-bold">FAST grade points</h2>
          <table className="mt-2 w-full tabular-nums">
            <tbody>
              {GRADES.map(([g, p]) => (
                <tr key={g} className="border-b border-rule last:border-0">
                  <td className="py-1 font-semibold">{g}</td>
                  <td className="py-1 text-right">{p.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="mt-3 grid gap-1.5 text-xs text-ink-soft">
            <li>D is the lowest pass. FA is a fail for short attendance.</li>
            <li>W and I grades are not counted in the GPA.</li>
            <li>If you repeat a course, only the latest grade counts, even if it is lower.</li>
            <li>A BS needs a CGPA of at least 2.00 to avoid a warning and to graduate.</li>
          </ul>
          <a
            href="https://nu.edu.pk/Student/Grading"
            target="_blank"
            rel="noopener noreferrer"
            className="ink-link mt-3 inline-block text-xs font-semibold"
          >
            FAST grading rules
          </a>
        </aside>
      </div>
    </div>
  );
}
