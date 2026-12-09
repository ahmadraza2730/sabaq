import type { Metadata } from "next";
import Link from "next/link";
import { LeetCodeList } from "@/components/LeetCodeList";
import { COURSE_SETS } from "@/lib/leetcode";
import { listProblems, TRACKS, type Track } from "@/lib/practice";
import { createClient, getSession } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Coding practice",
  description: "PF, OOP and DSA practice problems with a built-in C++ and Java compiler, plus every LeetCode problem sorted by FAST course.",
};

const LEVEL_TONE: Record<string, string> = {
  Easy: "text-ok",
  Medium: "text-ink",
  Hard: "text-margin",
};

export default async function PracticePage(props: PageProps<"/practice">) {
  const query = await props.searchParams;
  // One course filter for both lists. Older links used ?track=PF|OOP|DSA.
  const LEGACY: Record<string, string> = { PF: "pf", OOP: "oop", DSA: "ds" };
  const rawCourse = typeof query.course === "string" ? query.course : LEGACY[String(query.track ?? "").toUpperCase()] ?? "";
  const course = rawCourse in COURSE_SETS ? rawCourse : "";
  const TRACK_FOR: Record<string, Track> = { pf: "PF", oop: "OOP", ds: "DSA" };
  const session = await getSession();
  const problems = listProblems();

  let solved = new Set<string>();
  let streak = 0;
  let activeDays = new Set<string>();
  if (session) {
    const supabase = await createClient();
    const since = new Date(Date.now() - 120 * 24 * 3_600_000).toISOString();
    const [{ data }, { data: runs }] = await Promise.all([
      supabase.from("practice_solved").select("problem_slug"),
      supabase
        .from("code_runs")
        .select("created_at")
        .eq("user_id", session.userId)
        .eq("kind", "run")
        .gte("created_at", since)
        .limit(5000),
    ]);
    solved = new Set((data ?? []).map((r) => r.problem_slug as string));
    const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
    activeDays = new Set((runs ?? []).map((r) => day(new Date(r.created_at as string))));
    // Count back from today (or yesterday, if today has no practice yet).
    const cursor = new Date();
    if (!activeDays.has(day(cursor))) cursor.setDate(cursor.getDate() - 1);
    while (activeDays.has(day(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
  }
  const last28 = Array.from({ length: 28 }, (_, i) => {
    const d = new Date(Date.now() - (27 - i) * 24 * 3_600_000);
    return d.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
  });

  const tracks = (Object.keys(TRACKS) as Track[]).filter((t) => !course || TRACK_FOR[course] === t);
  const solvedCount = problems.filter((p) => solved.has(p.slug)).length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 pt-10">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
            Coding practice
          </h1>
          <p className="mt-3 text-lg text-ink-soft">
            Sabaq problems you can run right here in C++ or Java, and{" "}
            <a href="#leetcode" className="ink-link font-semibold text-ink">every LeetCode problem</a>{" "}
            sorted by FAST course.
          </p>
        </div>
        <Link href="/compiler" className="btn btn-quiet">
          Open the compiler
        </Link>
      </div>

      {session ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-[auto_auto_1fr] sm:items-center">
          <div className="sheet sheet-tight p-4">
            <span className="stat-number ink-gradient text-4xl tabular-nums">{streak}</span>
            <span className="ml-2 text-sm text-ink-soft">day streak {streak > 0 ? "🔥" : ""}</span>
          </div>
          <div className="sheet sheet-tight p-4">
            <span className="stat-number ink-gradient text-4xl tabular-nums">{solvedCount}</span>
            <span className="ml-2 text-sm text-ink-soft">of {problems.length} solved</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div aria-label="Practice in the last 4 weeks" className="grid grid-flow-col grid-rows-4 gap-1">
              {last28.map((d) => (
                <span
                  key={d}
                  title={d}
                  className={`size-3 rounded-sm ${activeDays.has(d) ? "bg-[linear-gradient(135deg,var(--color-ultra),var(--color-ultra-2))]" : "bg-rule"}`}
                />
              ))}
            </div>
            <Link href="/practice/leaderboard" className="btn btn-quiet h-9 px-3 py-0 text-sm">
              Leaderboard
            </Link>
          </div>
        </div>
      ) : (
        <p className="mt-5 text-sm">
          <Link href="/login?next=/practice" className="ink-link font-semibold">Sign in</Link> to save your solutions,
          keep a daily streak and join the{" "}
          <Link href="/practice/leaderboard" className="ink-link font-semibold">leaderboard</Link>.
        </p>
      )}

      <nav aria-label="Course" className="mt-6 flex flex-wrap gap-1.5">
        {[["", "All courses"], ...Object.entries(COURSE_SETS).map(([key, set]) => [key, set.short])].map(([key, label]) => (
          <Link
            key={key || "all"}
            href={key ? `/practice?course=${key}` : "/practice"}
            aria-current={course === key ? "page" : undefined}
            className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${
              course === key ? "border-ink bg-ink text-sheet" : "border-rule bg-sheet hover:border-ink"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {tracks.map((track) => {
        const items = problems.filter((p) => p.track === track);
        const done = items.filter((p) => solved.has(p.slug)).length;
        return (
          <section key={track} className="mt-10">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 className="font-display text-2xl font-bold">
                {TRACKS[track].name}{" "}
                <span className="text-base font-normal text-ink-soft">{TRACKS[track].course}</span>
              </h2>
              <p className="text-sm text-ink-soft">
                {TRACKS[track].blurb}
                {session && ` ${done}/${items.length} solved.`}
              </p>
            </div>
            <ul className="sheet">
              {items.map((p, i) => (
                <li key={p.slug} className="line">
                  <span className="in-margin text-sm tabular-nums text-ink-soft">
                    {solved.has(p.slug) ? (
                      <span className="font-bold text-ok" aria-label="Solved">
                        ✓
                      </span>
                    ) : (
                      i + 1
                    )}
                  </span>
                  <span className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5">
                    <Link href={`/practice/${p.slug}`} className="font-medium hover:underline">
                      {p.title}
                    </Link>
                    <span className={`text-sm font-semibold ${LEVEL_TONE[p.difficulty]}`}>
                      {p.difficulty}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <LeetCodeList query={query} course={course} />
    </>
  );
}
