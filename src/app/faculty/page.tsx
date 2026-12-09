import type { Metadata } from "next";
import { FacultyDirectory } from "@/components/FacultyDirectory";
import { Reveal } from "@/components/Reveal";
import { parseRollNumber } from "@/lib/fast";
import { CAMPUS_INFO, FACULTY_READ_ON, listFaculty, type CampusCode } from "@/lib/faculty";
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
  const heads = people.filter((p) => p.h).length;
  const supervisors = people.filter((p) => p.s).length;

  return (
    <div className="pt-10">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
        FAST <span className="ink-gradient">faculty</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">
        Find any teacher&apos;s official email, department and office extension, across all six campuses.
        {defaultCampus !== "all" && !asked && <> Showing your campus first.</>}
      </p>

      <Reveal as="ul" className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [people.length.toLocaleString("en-US"), "faculty members"],
          [withEmail.toLocaleString("en-US"), "with an official email"],
          [String(heads), "heads of department and school"],
          [String(supervisors), "HEC approved PhD supervisors"],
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

      <section className="mt-14 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="sheet sheet-tight p-5 pl-7">
          <h2 className="font-display text-xl font-bold">Writing to a teacher</h2>
          <ul className="mt-3 grid gap-2 text-sm text-ink-soft">
            <li>Send it from your FAST student email, so it is not lost in spam.</li>
            <li>
              Put the course code and your section in the subject, such as &ldquo;CS2001 BCS-3A: question about
              Assignment 2&rdquo;.
            </li>
            <li>Start with your name and roll number, ask one clear question, and keep it short.</li>
            <li>For grades and attendance, ask in office hours or through the course&apos;s Classroom first.</li>
          </ul>
        </div>
        <div className="text-sm text-ink-soft">
          <h2 className="font-display text-xl font-bold text-ink">Where this comes from</h2>
          <p className="mt-3">
            Copied from each campus website&apos;s faculty pages on {FACULTY_READ_ON}. Only university
            addresses are shown; where a campus lists none, the card links to the official profile instead.
            Staff change every semester, so check the campus site if an address bounces.
          </p>
          <ul className="mt-3 grid gap-1">
            {Object.values(CAMPUS_INFO).map((c) => (
              <li key={c.name}>
                <a href={c.source} target="_blank" rel="noopener noreferrer" className="ink-link font-semibold text-ink">
                  {c.name} faculty pages
                </a>
                {c.phone && <span> · {c.phone}</span>}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
