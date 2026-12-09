import type { Metadata } from "next";
import Link from "next/link";
import { CAMPUS_INFO, listFaculty, type CampusCode } from "@/lib/faculty";

export const metadata: Metadata = {
  title: "FAST-NUCES at a glance",
  description: "Pakistan's first computer science degree, six campuses, NaSCon, SOFTEC and PROCOM: FAST-NUCES at a glance.",
};

const MILESTONES = [
  { year: "1980", text: "Justice (Retd) Syed Akhlaq Hussain sets up the Foundation for Advancement of Science and Technology (FAST)." },
  { year: "1985", text: "FAST starts Pakistan's first undergraduate degree in computer science." },
  { year: "2000", text: "FAST-NUCES gets its federal charter on 1 July, becoming the country's first multi-campus private university." },
  { year: "2014", text: "The Chiniot-Faisalabad campus opens in May as the fifth campus, and the first residential one." },
  { year: "2025", text: "The Multan campus takes its first batch in autumn: the sixth campus and the first of its kind in South Punjab." },
  { year: "2026", text: "Times Higher Education places FAST-NUCES in the 801–1000 band of its World University Rankings 2027." },
];

const CAMPUSES: { code: CampusCode; note: string }[] = [
  { code: "isb", note: "Head office and the main H-11 campus. Home of NaSCon." },
  { code: "lhr", note: "The largest faculty. Home of SOFTEC and the SOFTEC Society." },
  { code: "khi", note: "Main campus on the National Highway. Home of PROCOM." },
  { code: "pwr", note: "One of the four original computer science institutes." },
  { code: "cfd", note: "Opened in 2014 on the Faisalabad–Chiniot road. The first residential campus." },
  { code: "mtn", note: "The newest campus, teaching AI, CS and SE since autumn 2025." },
];

const EVENTS = [
  {
    name: "NaSCon",
    campus: "Islamabad",
    text: "The National Solutions Convention: three days of coding, engineering, business and creative competitions, with teams from across the country.",
  },
  {
    name: "SOFTEC",
    campus: "Lahore",
    text: "Run by students since 1995, and called Pakistan's largest student-run tech event: software, engineering and gaming competitions plus a project exhibition.",
  },
  {
    name: "PROCOM",
    campus: "Karachi",
    text: "A two-day tech and business event that drew more than 5,000 people in 2025, with competitions, talks and an industry expo.",
  },
];

export default function FastPage() {
  const faculty = listFaculty();
  const byCampus = new Map<string, number>();
  for (const p of faculty) byCampus.set(p.c, (byCampus.get(p.c) ?? 0) + 1);
  const phd = faculty.filter((p) => p.s).length;

  return (
    <div className="pt-10">
      <section className="max-w-3xl">
        <p className="font-display text-sm font-bold text-ultra">National University of Computer and Emerging Sciences</p>
        <h1 className="mt-2 font-display text-5xl font-extrabold tracking-tight sm:text-7xl">
          FAST<span className="ink-gradient">-NUCES</span>
        </h1>
        <p className="mt-4 text-xl text-ink-soft">
          Where computer science in Pakistan started. Six campuses, more than nine hundred teachers, and three of the
          country&apos;s biggest student tech events.
        </p>
      </section>

      <dl className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["1985", "Pakistan's first CS degree"],
          ["6", "campuses"],
          [faculty.length.toLocaleString(), `teachers, ${phd} PhD supervisors`],
          ["801–1000", "THE World Rankings 2027"],
        ].map(([value, label]) => (
          <div key={label} className="sheet sheet-tight p-4">
            <dt className="sr-only">{label}</dt>
            <dd className="stat-number ink-gradient text-3xl sm:text-4xl">{value}</dd>
            <dd className="mt-1 text-sm text-ink-soft">{label}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-16 grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h2 className="font-display text-3xl font-bold">Forty-six years in six lines</h2>
          <p className="mt-2 text-ink-soft">From a foundation set up to train Pakistan&apos;s first computer scientists to a six-campus university.</p>
        </div>
        <ol className="relative grid gap-5 border-l-2 border-rule pl-6">
          {MILESTONES.map((m) => (
            <li key={m.year} className="relative">
              <span className="absolute -left-[33px] top-1 size-3.5 rounded-full bg-[linear-gradient(135deg,var(--color-ultra),var(--color-ultra-2))] ring-4 ring-paper" />
              <p className="font-display text-xl font-extrabold">{m.year}</p>
              <p className="text-ink-soft">{m.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold">Six campuses</h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CAMPUSES.map((c) => (
            <li key={c.code} className="lift sheet sheet-tight flex flex-col p-5">
              <p className="font-display text-xl font-bold">{CAMPUS_INFO[c.code].name}</p>
              <p className="mt-1 flex-1 text-sm text-ink-soft">{c.note}</p>
              <div className="mt-4 flex items-center justify-between gap-3 text-sm">
                <Link href={`/faculty?campus=${c.code}`} className="ink-link">
                  {byCampus.get(c.code) ?? 0} teachers
                </Link>
                <a href={CAMPUS_INFO[c.code].site} target="_blank" rel="noopener noreferrer" className="ink-link text-ink-soft">
                  Website
                </a>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16">
        <h2 className="font-display text-3xl font-bold">The big three events</h2>
        <ul className="mt-5 grid gap-3 lg:grid-cols-3">
          {EVENTS.map((e) => (
            <li key={e.name} className="sheet sheet-tight p-6">
              <p className="font-display text-4xl font-extrabold ink-gradient">{e.name}</p>
              <p className="mt-1 text-sm font-semibold text-ink-soft">FAST {e.campus}</p>
              <p className="mt-3 text-ink-soft">{e.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="sheet mt-16 grid gap-6 p-8 sm:grid-cols-[1fr_auto] sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold sm:text-3xl">Want in?</h2>
          <p className="mt-1 text-ink-soft">Everything about the admission test, merit and fees, in one place.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admissions" className="btn">
            How to apply
          </Link>
          <Link href="/events" className="btn btn-quiet">
            Upcoming events
          </Link>
        </div>
      </section>
    </div>
  );
}
