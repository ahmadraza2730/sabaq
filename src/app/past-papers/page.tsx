import type { Metadata } from "next";
import Link from "next/link";
import { one } from "@/components/ErrorNote";
import { PastPaperList } from "@/components/PastPaperList";
import { Reveal } from "@/components/Reveal";
import { PAPER_SOURCES, PAPERS_UPDATED, listPaperCourses, listPastPapers, type PaperCourse } from "@/lib/pastPapers";

export const metadata: Metadata = {
  title: "FAST past papers",
  description:
    "Sessionals, mids, finals and quizzes for FAST-NUCES courses from every campus, many with solutions, gathered from student archives.",
};

function CourseCard({ c }: { c: PaperCourse }) {
  return (
    <li className="lift sheet sheet-tight relative p-4 pl-6">
      <Link href={`/past-papers/${c.slug}`} className="font-display text-base font-bold leading-snug after:absolute after:inset-0 after:content-['']">
        {c.name}
      </Link>
      <span className="mt-0.5 block text-xs text-ink-soft">
        {[c.code, c.newest ? `to ${c.newest}` : null].filter(Boolean).join(" · ")}
      </span>
      <span className="mt-3 flex items-baseline gap-3">
        <span className="stat-number ink-gradient text-3xl tabular-nums">{c.count}</span>
        <span className="text-sm text-ink-soft">
          {c.count === 1 ? "paper" : "papers"}
          {c.solved > 0 && <>, {c.solved} solved</>}
        </span>
      </span>
      {c.campuses.length > 0 && (
        <span className="mt-2 block text-xs text-ink-soft">{c.campuses.join(", ")}</span>
      )}
    </li>
  );
}

export default async function PastPapersPage({ searchParams }: PageProps<"/past-papers">) {
  const query = await searchParams;
  const q = (one(query.q) ?? "").trim().toLowerCase();
  const [courses, all] = await Promise.all([listPaperCourses(), listPastPapers()]);
  const papers = all.filter((p) => p.kind !== "Course outline");

  const words = q.split(/\s+/).filter(Boolean);
  const matchesCourse = (c: PaperCourse) =>
    words.every((w) => `${c.name} ${c.code ?? ""} ${c.slug}`.toLowerCase().includes(w));
  const shownCourses = q ? courses.filter(matchesCourse) : courses;
  const paperHits = q
    ? papers.filter((p) =>
        words.every((w) => `${p.name} ${p.folder} ${p.courseCode ?? ""} ${p.term ?? ""} ${p.kind}`.toLowerCase().includes(w)),
      )
    : [];

  const semesters = [1, 2, 3, 4, 5, 6, 7, 8]
    .map((n) => ({
      n,
      courses: shownCourses.filter((c) => c.semester === n).sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .filter((s) => s.courses.length > 0);
  const others = shownCourses.filter((c) => c.semester === null);

  const solved = papers.filter((p) => p.solution).length;
  const campuses = new Set(papers.map((p) => p.campus).filter(Boolean));
  const perSource = new Map<string, number>();
  for (const p of papers) perSource.set(p.source.repo, (perSource.get(p.source.repo) ?? 0) + 1);

  return (
    <div className="pt-10">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
        FAST <span className="ink-gradient">past papers</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">
        Sessionals, mids, finals and quizzes from {PAPER_SOURCES.length} student archives, sorted by course.
        Copies of the same file in different archives are shown once.
      </p>

      <Reveal as="ul" className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [papers.length.toLocaleString("en-US"), "papers and quizzes"],
          [solved.toLocaleString("en-US"), "with solutions"],
          [String(courses.length), "courses"],
          [String(campuses.size), "campuses named"],
        ].map(([value, label]) => (
          <li key={label} className="spot sheet sheet-tight relative p-4 pl-6">
            <span className="stat-number ink-gradient block text-3xl sm:text-4xl">{value}</span>
            <span className="mt-1 block text-sm text-ink-soft">{label}</span>
          </li>
        ))}
      </Reveal>

      <form className="mt-7 flex max-w-xl gap-2">
        <label htmlFor="pq" className="sr-only">Search past papers</label>
        <input
          id="pq"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Course, code or exam, such as OOP final 2024"
          className="field"
        />
        <button className="btn">Search</button>
      </form>

      <nav aria-label="Semesters" className="mt-5 flex flex-wrap gap-1.5 text-sm">
        {semesters.map((s) => (
          <a key={s.n} href={`#sem-${s.n}`} className="rounded border border-rule bg-sheet px-3 py-1.5 font-semibold hover:border-ultra">
            Semester {s.n}
          </a>
        ))}
        {others.length > 0 && (
          <a href="#electives" className="rounded border border-rule bg-sheet px-3 py-1.5 font-semibold hover:border-ultra">
            Electives and others
          </a>
        )}
        {q && (
          <Link href="/past-papers" className="px-2 py-1.5 underline">
            Clear search
          </Link>
        )}
      </nav>

      {q && paperHits.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 font-display text-2xl font-bold">
            Papers matching &ldquo;{q}&rdquo;{" "}
            <span className="text-base font-normal tabular-nums text-ink-soft">{paperHits.length}</span>
          </h2>
          <PastPaperList papers={paperHits.slice(0, 120)} showFolder />
          {paperHits.length > 120 && (
            <p className="mt-3 text-sm text-ink-soft">Showing the newest 120. Open a course below for the rest.</p>
          )}
        </section>
      )}

      {q && shownCourses.length === 0 && paperHits.length === 0 && (
        <p className="mt-10 text-ink-soft">Nothing matches that search. Try the course code or a shorter name.</p>
      )}

      {semesters.map((s) => (
        <section key={s.n} id={`sem-${s.n}`} className="mt-12 scroll-mt-24">
          <h2 className="mb-4 font-display text-3xl font-bold">Semester {s.n}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {s.courses.map((c) => (
              <CourseCard key={c.slug} c={c} />
            ))}
          </ul>
        </section>
      ))}

      {others.length > 0 && (
        <section id="electives" className="mt-12 scroll-mt-24">
          <h2 className="font-display text-3xl font-bold">Electives and other courses</h2>
          <p className="mb-4 mt-1 text-ink-soft">Courses that are not in a Sabaq roadmap yet.</p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {others
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((c) => (
                <CourseCard key={c.slug} c={c} />
              ))}
          </ul>
        </section>
      )}

      <section id="sources" className="mt-16 scroll-mt-24">
        <h2 className="font-display text-2xl font-bold">Where these papers come from</h2>
        <p className="mt-1 max-w-2xl text-ink-soft">
          Every paper stays in the GitHub archive that collected it, and opens there. Thank the students who
          keep them, and add your own papers to their archives. Index updated {PAPERS_UPDATED}.
        </p>
        <ul className="sheet mt-4">
          {PAPER_SOURCES.filter((s) => perSource.get(s.repo))
            .sort((a, b) => (perSource.get(b.repo) ?? 0) - (perSource.get(a.repo) ?? 0))
            .map((s) => (
              <li key={s.repo} className="line">
                <span className="in-margin text-sm font-semibold tabular-nums">{perSource.get(s.repo)}</span>
                <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="break-all font-medium hover:text-ultra">
                    {s.repo}
                  </a>
                  <span className="text-sm text-ink-soft">{s.campus ?? "Campus not stated"}</span>
                </span>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}
