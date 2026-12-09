import type { Metadata } from "next";
import Link from "next/link";
import { Countdown } from "@/components/Countdown";
import { PhoneReminders } from "@/components/PhoneReminders";
import { ErrorNote, one } from "@/components/ErrorNote";
import { addExam, deleteExam } from "@/app/more-actions";
import { listExams, nowMs, pkDay, revisionPlan, type PlanDay } from "@/lib/exams";
import { listPaperCourses } from "@/lib/pastPapers";
import { VAPID_PUBLIC } from "@/lib/push";
import { getSession } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Exam countdown and revision plan",
  description: "Enter your FAST datesheet once and get a countdown to every paper and a day-by-day revision plan.",
};

const TASK: Record<PlanDay["task"], string> = {
  notes: "Go through the notes and make flashcards",
  papers: "Solve past papers",
  mock: "Take a timed mock exam",
  exam: "Exam day",
  rest: "Rest",
};

function niceDay(day: string) {
  return new Date(`${day}T12:00:00+05:00`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Karachi",
  });
}

function niceTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" });
}

function taskLink(p: PlanDay) {
  const slug = p.exam?.course_slug;
  if (!slug) return null;
  if (p.task === "papers") return { href: `/past-papers/${slug}`, label: "Past papers" };
  if (p.task === "mock") return { href: `/mock?course=${slug}`, label: "Mock exam" };
  if (p.task === "notes") return { href: `/flashcards?course=${slug}`, label: "Flashcards" };
  return null;
}

export default async function ExamsPage({ searchParams }: PageProps<"/exams">) {
  const query = await searchParams;
  const session = await getSession();

  if (!session) {
    return (
      <div className="pt-10">
        <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          Exam <span className="ink-gradient">countdown</span>
        </h1>
        <p className="mt-3 max-w-xl text-lg text-ink-soft">
          Enter your datesheet once. See how long is left for every paper and get a day-by-day revision plan.
        </p>
        <Link href="/login?next=/exams" className="btn mt-6">
          Sign in to add your datesheet
        </Link>
      </div>
    );
  }

  const [exams, courses] = await Promise.all([listExams(), listPaperCourses()]);
  const now = nowMs();
  const today = pkDay(new Date(now));
  const upcoming = exams.filter((e) => new Date(e.starts_at).getTime() > now - 3 * 3_600_000);
  const past = exams.filter((e) => new Date(e.starts_at).getTime() <= now - 3 * 3_600_000);
  const plan = revisionPlan(upcoming, today);
  const sortedCourses = [...courses].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            Exam <span className="ink-gradient">countdown</span>
          </h1>
          <p className="mt-3 max-w-xl text-lg text-ink-soft">Your datesheet, the time left for each paper, and what to study each day.</p>
        </div>
      </div>

      <ErrorNote message={one(query.error)} />
      {one(query.notice) && <p className="mt-4 text-sm font-semibold text-ok">{one(query.notice)}</p>}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="font-display text-2xl font-bold">Coming up</h2>
          {upcoming.length === 0 ? (
            <p className="sheet sheet-tight mt-3 p-5 text-ink-soft">No papers yet. Add your first one from the datesheet.</p>
          ) : (
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {upcoming.map((e) => (
                <li key={e.id} className="sheet sheet-tight p-4">
                  <p className="text-xs font-semibold text-ink-soft">{e.kind}</p>
                  <p className="mt-0.5 font-semibold leading-snug">{e.course}</p>
                  <p className="mt-1 text-sm text-ink-soft">
                    {niceDay(pkDay(new Date(e.starts_at)))}, {niceTime(e.starts_at)}
                    {e.room && <> · {e.room}</>}
                  </p>
                  <p className="mt-3">
                    <Countdown to={e.starts_at} initialNow={now} />
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                    {e.course_slug && (
                      <>
                        <Link href={`/past-papers/${e.course_slug}`} className="ink-link">Past papers</Link>
                        <Link href={`/mock?course=${e.course_slug}`} className="ink-link">Mock</Link>
                        <Link href={`/flashcards?course=${e.course_slug}`} className="ink-link">Flashcards</Link>
                      </>
                    )}
                    <form action={deleteExam.bind(null, e.id)} className="ml-auto">
                      <button className="text-xs text-ink-soft hover:text-margin hover:underline">Remove</button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {plan.length > 0 && (
            <>
              <h2 className="mt-10 font-display text-2xl font-bold">Revision plan</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Each day goes to the next paper: notes first, past papers in the last three days, a timed mock the day before.
              </p>
              <ol className="sheet mt-3 divide-y divide-rule">
                {plan.map((p) => {
                  const go = taskLink(p);
                  return (
                    <li key={p.day} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                      <span className={`w-24 shrink-0 text-sm tabular-nums ${p.day === today ? "font-bold text-ink" : "text-ink-soft"}`}>
                        {p.day === today ? "Today" : niceDay(p.day)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`font-medium ${p.task === "exam" ? "ink-gradient font-bold" : ""}`}>{TASK[p.task]}</span>
                        {p.exam && <span className="text-ink-soft"> · {p.exam.course}</span>}
                      </span>
                      {go && (
                        <Link href={go.href} className="text-sm font-semibold text-ultra hover:underline">
                          {go.label}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </section>

        <aside className="grid content-start gap-6">
          <form action={addExam} className="sheet sheet-tight grid gap-3 p-5">
            <h2 className="font-display text-xl font-bold">Add a paper</h2>
            <label className="grid gap-1 text-sm">
              <span className="font-semibold">Course</span>
              <select name="course_slug" className="field" defaultValue="">
                <option value="">Pick a course</option>
                {sortedCourses.map((c) => (
                  <option key={c.slug} value={`${c.slug}|${c.name}`}>
                    {c.name}
                    {c.code ? ` (${c.code})` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="text-ink-soft">Not in the list? Write it</span>
              <input name="course" className="field" placeholder="Course name" maxLength={120} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-sm">
                <span className="font-semibold">Paper</span>
                <select name="kind" className="field" defaultValue="Final">
                  {["Sessional I", "Sessional II", "Mid", "Final", "Quiz", "Lab", "Other"].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                <span className="font-semibold">Room</span>
                <input name="room" className="field" placeholder="Optional" maxLength={60} />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="font-semibold">Date</span>
                <input type="date" name="date" required min={today} className="field" />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="font-semibold">Time</span>
                <input type="time" name="time" defaultValue="09:00" className="field" />
              </label>
            </div>
            <button className="btn">Add paper</button>
          </form>

          <PhoneReminders publicKey={VAPID_PUBLIC} />

          {past.length > 0 && (
            <div className="sheet sheet-tight p-5 text-sm">
              <h2 className="font-semibold">Done</h2>
              <ul className="mt-2 grid gap-1.5 text-ink-soft">
                {past.slice(-8).map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3">
                    <span>
                      {e.course} {e.kind}
                    </span>
                    <form action={deleteExam.bind(null, e.id)}>
                      <button className="text-xs hover:text-margin hover:underline">Remove</button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
