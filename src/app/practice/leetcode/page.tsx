import type { Metadata } from "next";
import Link from "next/link";
import { SolvedBox, SolvedCount } from "@/components/LeetCodeSolved";
import { COURSE_SETS, filterLeetCode, leetCodeUrl, listLeetCode, topicCounts } from "@/lib/leetcode";

export const metadata: Metadata = {
  title: "All LeetCode problems",
  description: "Every LeetCode problem, searchable by topic, difficulty and FAST course, with links to solve each one.",
};

const PER_PAGE = 50;
const LEVEL_TONE: Record<string, string> = { Easy: "text-ok", Medium: "text-ultra-2", Hard: "text-margin" };

function one(v: string | string[] | undefined) {
  return typeof v === "string" ? v : "";
}

export default async function LeetCodePage(props: PageProps<"/practice/leetcode">) {
  const query = await props.searchParams;
  const q = one(query.q).slice(0, 80);
  const level = ["easy", "medium", "hard"].includes(one(query.level)) ? one(query.level) : "";
  const course = one(query.course) in COURSE_SETS ? one(query.course) : "";
  const topics = topicCounts();
  const topic = topics.some((t) => t.slug === one(query.topic)) ? one(query.topic) : "";
  const free = one(query.free) === "1";

  const all = listLeetCode();
  const results = filterLeetCode({ q, level, topic, course, free });
  const pages = Math.max(1, Math.ceil(results.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(one(query.page)) || 1));
  const shown = results.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const link = (change: Record<string, string>) => {
    const params = new URLSearchParams();
    const state: Record<string, string> = { q, level, topic, course, free: free ? "1" : "", page: "", ...change };
    for (const [k, v] of Object.entries(state)) if (v) params.set(k, v);
    const s = params.toString();
    return s ? `/practice/leetcode?${s}` : "/practice/leetcode";
  };

  const counts = { easy: 0, medium: 0, hard: 0 };
  for (const p of all) counts[p.level.toLowerCase() as keyof typeof counts]++;

  return (
    <div className="pt-10">
      <Link href="/practice" className="ink-link text-sm text-ink-soft">
        Coding practice
      </Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
            All LeetCode <span className="ink-gradient">problems</span>
          </h1>
          <p className="mt-3 text-lg text-ink-soft">
            {all.length.toLocaleString()} problems: {counts.easy.toLocaleString()} easy, {counts.medium.toLocaleString()} medium
            and {counts.hard.toLocaleString()} hard. Filter by your FAST course or topic, then solve on LeetCode.
          </p>
        </div>
        <a href={link({ page: "" }).replace("/practice/leetcode", "/practice/leetcode/random")} target="_blank" rel="noopener noreferrer" className="btn">
          Pick one at random
        </a>
      </div>

      <nav aria-label="FAST course" className="mt-6 flex flex-wrap gap-1.5">
        <Link
          href={link({ course: "" })}
          aria-current={!course ? "page" : undefined}
          className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${!course ? "border-ink bg-ink text-sheet" : "border-rule bg-sheet hover:border-ink"}`}
        >
          Every course
        </Link>
        {Object.entries(COURSE_SETS).map(([key, set]) => (
          <Link
            key={key}
            href={link({ course: key, topic: "" })}
            aria-current={course === key ? "page" : undefined}
            title={`${set.name} (${set.course})`}
            className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${course === key ? "border-ink bg-ink text-sheet" : "border-rule bg-sheet hover:border-ink"}`}
          >
            {set.name}
          </Link>
        ))}
      </nav>

      <form action="/practice/leetcode" className="sheet sheet-tight mt-4 grid gap-3 p-4 sm:grid-cols-[1fr_9rem_14rem_auto] sm:items-end">
        {course && <input type="hidden" name="course" value={course} />}
        <label className="grid gap-1 text-sm">
          <span className="font-semibold">Search</span>
          <input name="q" defaultValue={q} placeholder="Number, title or topic, such as 206 or two sum" className="field" />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-semibold">Difficulty</span>
          <select name="level" defaultValue={level} className="field">
            <option value="">Any</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-semibold">Topic</span>
          <select name="topic" defaultValue={topic} className="field">
            <option value="">Any topic</option>
            {topics.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name} ({t.count})
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="free" value="1" defaultChecked={free} className="size-4 accent-[var(--color-ultra)]" />
            Free only
          </label>
          <button type="submit" className="btn">
            Show
          </button>
        </div>
      </form>

      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2 text-sm text-ink-soft">
        <p>
          {results.length.toLocaleString()} {results.length === 1 ? "problem" : "problems"}
          {(q || level || topic || course || free) && (
            <>
              {" · "}
              <Link href="/practice/leetcode" className="ink-link">
                Clear filters
              </Link>
            </>
          )}
        </p>
        <SolvedCount total={all.length} />
      </div>

      {shown.length === 0 ? (
        <p className="sheet sheet-tight mt-3 p-5 text-ink-soft">No problems match. Try a shorter search or another topic.</p>
      ) : (
        <ul className="sheet mt-3 divide-y divide-rule">
          {shown.map((p) => (
            <li key={p.id} className="flex items-start gap-3 px-4 py-3 sm:items-center">
              <SolvedBox id={p.id} title={p.title} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-sm tabular-nums text-ink-soft">{p.id}.</span>
                  <a href={leetCodeUrl(p.slug)} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">
                    {p.title}
                  </a>
                  {p.premium && (
                    <span className="rounded border border-hi/60 px-1.5 text-[11px] font-semibold text-ink-soft" title="Needs LeetCode Premium">
                      Premium
                    </span>
                  )}
                </div>
                {p.topics.length > 0 && (
                  <p className="mt-0.5 truncate text-xs text-ink-soft">{p.topics.slice(0, 4).join(", ")}</p>
                )}
              </div>
              <span className={`w-16 shrink-0 text-right text-sm font-semibold ${LEVEL_TONE[p.level]}`}>{p.level}</span>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-3 text-sm">
          {page > 1 ? (
            <Link href={link({ page: String(page - 1) })} className="btn btn-quiet h-9 px-4 py-0">
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-ink-soft">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={link({ page: String(page + 1) })} className="btn btn-quiet h-9 px-4 py-0">
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
