import type { Metadata } from "next";
import Link from "next/link";
import { InstallButton } from "@/components/OfflinePapers";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = {
  title: "Student tools",
  description: "Timetable and attendance, GPA calculator, mock exams, saved papers, events, FYP corner and more for FAST-NUCES students.",
};

const I = {
  timetable: "M4 5h16v15H4zM4 9h16M9 3v4M15 3v4",
  work: "M5 5h14v16H5zM8 12l2.5 2.5L16 9",
  chat: "M4 5h16v11H8l-4 4zM8 9h8M8 12h5",
  mock: "M7 3h7l5 5v13H7zM10 13l2 2 4-4",
  paper: "M7 3h7l5 5v13H7zM14 3v5h5",
  saved: "M6 3h12v18l-6-4-6 4z",
  code: "M8 8l-4 4 4 4M16 8l4 4-4 4",
  terminal: "M4 5h16v14H4zM7 9l3 3-3 3M12 15h5",
  trophy: "M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4",
  gpa: "M5 3h14v18H5zM8 7h8M8 11h2M12 11h2M8 15h2M12 15h2M16 11v4",
  fyp: "M12 3l9 5-9 5-9-5zM7 11v5c3 2 7 2 10 0v-5",
  team: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3 3-5 6-5s6 2 6 5M17 11a3 3 0 1 0 0-6M21 20c0-2-1-4-4-5",
  event: "M4 5h16v15H4zM4 9h16M8 13h3v3H8z",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  apply: "M12 3l9 5-9 5-9-5zM21 8v6",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  cards: "M4 7h12v13H4zM8 4h12v13",
  flag: "M5 21V4M5 4h12l-2 4 2 4H5",
  cv: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h4",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
};

const GROUPS: { title: string; tools: { href: string; name: string; text: string; icon: string }[] }[] = [
  {
    title: "Every day",
    tools: [
      { href: "/timetable", name: "Timetable", text: "Classes and absences left", icon: I.timetable },
      { href: "/tasks", name: "My work", text: "Due dates and reminders", icon: I.work },
      { href: "/assistant", name: "Study assistant", text: "Ask about any course", icon: I.chat },
    ],
  },
  {
    title: "Exams",
    tools: [
      { href: "/exams", name: "Exam countdown", text: "Datesheet and revision plan", icon: I.clock },
      { href: "/past-papers", name: "Past papers", text: "2,300+ papers by course", icon: I.paper },
      { href: "/mock", name: "Mock exams", text: "Timed papers with answers", icon: I.mock },
    ],
  },
  {
    title: "Revision",
    tools: [
      { href: "/flashcards", name: "Flashcards", text: "Cards and quick quizzes", icon: I.cards },
      { href: "/saved", name: "Saved papers", text: "Read offline", icon: I.saved },
      { href: "/gpa", name: "GPA calculator", text: "GPA, CGPA, final marks", icon: I.gpa },
    ],
  },
  {
    title: "Coding",
    tools: [
      { href: "/practice", name: "Practice", text: "Sabaq and LeetCode problems", icon: I.code },
      { href: "/contests", name: "Contests", text: "LeetCode, Codeforces, CodeChef", icon: I.flag },
      { href: "/practice/leaderboard", name: "Leaderboard", text: "Most problems solved", icon: I.trophy },
    ],
  },
  {
    title: "Career",
    tools: [
      { href: "/cv", name: "CV and internships", text: "Build, get feedback, apply", icon: I.cv },
      { href: "/fyp", name: "FYP corner", text: "Ideas and supervisors", icon: I.fyp },
      { href: "/teams", name: "Team finder", text: "Partners for projects", icon: I.team },
    ],
  },
  {
    title: "Campus",
    tools: [
      { href: "/events", name: "Events", text: "Competitions and talks", icon: I.event },
      { href: "/books", name: "Book exchange", text: "Buy, sell, give away", icon: I.book },
      { href: "/faculty", name: "Faculty", text: "Teacher emails", icon: I.mail },
    ],
  },
  {
    title: "More",
    tools: [
      { href: "/fast", name: "FAST at a glance", text: "Campuses, history, big events", icon: I.star },
      { href: "/compiler", name: "Compiler", text: "Run C++ and Java", icon: I.terminal },
      { href: "/admissions", name: "How to apply", text: "For freshers", icon: I.apply },
    ],
  },
];

export default function ToolsPage() {
  return (
    <div className="pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            Student <span className="ink-gradient">tools</span>
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-ink-soft">Everything Sabaq can do, in one place.</p>
        </div>
        <InstallButton />
      </div>

      {GROUPS.map((g) => (
        <section key={g.title} className="mt-10">
          <h2 className="mb-4 font-display text-2xl font-bold">{g.title}</h2>
          <Reveal as="ul" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.tools.map((t) => (
              <li key={t.href} className="lift sheet sheet-tight relative flex items-center gap-4 p-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[linear-gradient(135deg,var(--color-ultra),var(--color-ultra-2))] text-white">
                  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                    <path d={t.icon} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span>
                  <Link href={t.href} className="font-display font-bold after:absolute after:inset-0 after:content-['']">
                    {t.name}
                  </Link>
                  <span className="mt-0.5 block text-sm text-ink-soft">{t.text}</span>
                </span>
              </li>
            ))}
          </Reveal>
        </section>
      ))}
    </div>
  );
}
