import type { Metadata } from "next";
import { FacultyDirectory } from "@/components/FacultyDirectory";
import { Reveal } from "@/components/Reveal";
import { parseRollNumber } from "@/lib/fast";
import { CAMPUS_INFO, listFaculty, type CampusCode } from "@/lib/faculty";
import { getSession } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "FAST faculty directory",
  description:
    "Every FAST-NUCES faculty member listed on the six campus websites, with official email, department, designation and extension.",
};

const SLUG_TO_CODE: Record<string, CampusCode> = {
  islamabad: "isb",
  lahore: "lhr",
  karachi: "khi",
  peshawar: "pwr",
  "chiniot-faisalabad": "cfd",
  multan: "mtn",
};

export default async function FacultyPage({ searchParams }: PageProps<"/faculty">) {
  const query = await searchParams;
  const q = typeof query.q === "string" ? query.q.slice(0, 80) : "";
  const asked = typeof query.campus === "string" && query.campus in CAMPUS_INFO ? (query.campus as CampusCode) : null;
  const session = await getSession();
  const roll = session?.profile.roll_number ? parseRollNumber(session.profile.roll_number) : null;
  const defaultCampus = asked ?? ((q ? null : roll && SLUG_TO_CODE[roll.campus.slug]) || "all");

  const people = listFaculty();
  const withEmail = people.filter((p) => p.e).length;
  const supervisors = people.filter((p) => p.s).length;

  return (
    <div className="pt-10">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
        FAST <span className="ink-gradient">faculty</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">
        Official email and office extension of every FAST teacher, on all six campuses.
      </p>

      <Reveal as="ul" className="mt-7 grid grid-cols-3 gap-3">
        {[
          [people.length.toLocaleString("en-US"), "faculty members"],
          [withEmail.toLocaleString("en-US"), "with an official email"],
          [String(supervisors), "PhD supervisors"],
        ].map(([value, label]) => (
          <li key={label} className="spot sheet sheet-tight relative p-4 pl-6">
            <span className="stat-number ink-gradient block text-3xl sm:text-4xl">{value}</span>
            <span className="mt-1 block text-sm text-ink-soft">{label}</span>
          </li>
        ))}
      </Reveal>

      <div className="mt-8">
        <FacultyDirectory people={people} campuses={CAMPUS_INFO} defaultCampus={defaultCampus} initialQuery={q} />
      </div>

    </div>
  );
}
