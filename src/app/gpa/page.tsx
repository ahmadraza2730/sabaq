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
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
        GPA <span className="ink-gradient">calculator</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">
        Semester GPA, CGPA, and the marks you need in the final, on FAST&apos;s grading scale.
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
          <p className="mt-3 text-xs text-ink-soft">D is the lowest pass. Below 2.00 CGPA is a warning.</p>
        </aside>
      </div>
    </div>
  );
}
