import type { Metadata } from "next";
import Link from "next/link";
import { InstallButton } from "@/components/OfflinePapers";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = {
  title: "Student tools",
  description: "Timetable and attendance, GPA calculator, mock exams, saved papers, events, FYP corner and more for FAST-NUCES students.",
};

const GROUPS: { title: string; tools: { href: string; name: string; text: string; icon: string }[] }[] = [
  {
    title: "Every day",
    tools: [
      { href: "/timetable", name: "Timetable and attendance", text: "Today's classes, what is next, and absences left before the 20% limit.", icon: "M4 5h16v15H4zM4 9h16M9 3v4M15 3v4" },
      { href: "/tasks", name: "My work", text: "Due dates from Google Classroom and your own reminders, with alerts.", icon: "M5 5h14v16H5zM8 12l2.5 2.5L16 9" },
      { href: "/assistant", name: "Study assistant", text: "Ask about any course in English or Roman Urdu.", icon: "M4 5h16v11H8l-4 4zM8 9h8M8 12h5" },
    ],
  },
  {
    title: "Exams",
    tools: [
      { href: "/mock", name: "Mock exams", text: "A fresh paper in the style of real FAST papers, with a timer and model answers.", icon: "M7 3h7l5 5v13H7zM10 13l2 2 4-4" },
      { href: "/past-papers", name: "Past papers", text: "2,300+ sessionals, mids, finals and quizzes from every campus.", icon: "M7 3h7l5 5v13H7zM14 3v5h5" },
      { href: "/saved", name: "Saved papers", text: "Papers kept on your phone for reading with no internet.", icon: "M6 3h12v18l-6-4-6 4z" },
      { href: "/gpa", name: "GPA calculator", text: "Semester GPA, CGPA, target CGPA and what you need in the final.", icon: "M5 3h14v18H5zM8 7h8M8 11h2M12 11h2M8 15h2M12 15h2M16 11v4" },
    ],
  },
  {
    title: "Coding",
    tools: [
      { href: "/practice", name: "Practice problems", text: "PF, OOP and DSA problems checked against hidden tests, with a daily streak.", icon: "M8 8l-4 4 4 4M16 8l4 4-4 4" },
      { href: "/practice/leaderboard", name: "Leaderboard", text: "See who has solved the most problems.", icon: "M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" },
      { href: "/compiler", name: "Compiler", text: "Run C++ and Java in the browser.", icon: "M4 5h16v14H4zM7 9l3 3-3 3M12 15h5" },
    ],
  },
  {
    title: "Campus life and beyond",
    tools: [
      { href: "/events", name: "Events and opportunities", text: "Competitions, hackathons, job fairs and internships, synced to your calendar.", icon: "M4 5h16v15H4zM4 9h16M8 13h3v3H8z" },
      { href: "/fyp", name: "FYP corner", text: "Project ideas, a proposal checklist, supervisors and teammates.", icon: "M12 3l9 5-9 5-9-5zM7 11v5c3 2 7 2 10 0v-5" },
      { href: "/teams", name: "Team finder", text: "Partners for projects, hackathons and study groups.", icon: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3 3-5 6-5s6 2 6 5M17 11a3 3 0 1 0 0-6M21 20c0-2-1-4-4-5" },
      { href: "/faculty", name: "Faculty directory", text: "Official email and office extension of every FAST teacher.", icon: "M4 6h16v12H4zM4 7l8 6 8-6" },
      { href: "/admissions", name: "How to get into FAST", text: "For your younger siblings and cousins: eligibility, test and merit.", icon: "M12 3l9 5-9 5-9-5zM21 8v6" },
    ],
  },
];

export default function ToolsPage() {
  return (
    <div className="pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
            Student <span className="ink-gradient">tools</span>
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-ink-soft">Everything in Sabaq besides the course pages, in one place.</p>
        </div>
        <InstallButton />
      </div>

      {GROUPS.map((g) => (
        <section key={g.title} className="mt-10">
          <h2 className="mb-4 font-display text-2xl font-bold">{g.title}</h2>
          <Reveal as="ul" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.tools.map((t) => (
              <li key={t.href} className="lift sheet sheet-tight relative flex gap-4 p-4 pl-6">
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
