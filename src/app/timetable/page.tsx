import type { Metadata } from "next";
import Link from "next/link";
import { one } from "@/components/ErrorNote";
import { addTimetableEntry, deleteTimetableEntry, markAttendance, markAttendanceForm } from "@/app/tool-actions";
import { listProgramRoadmap } from "@/lib/data";
import { isProgram } from "@/lib/fast";
import { getSession } from "@/lib/supabase/server";
import { ABSENCE_LIMIT, DAYS, SEMESTER_WEEKS, listTimetable, summarise, todayInPakistan, type Entry } from "@/lib/timetable";

export const metadata: Metadata = { title: "Timetable and attendance" };

function hm(t: string) {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")}${suffix}`;
}

function ClassCard({ e, compact = false }: { e: Entry; compact?: boolean }) {
  return (
    <div className={`rounded-lg border border-rule bg-sheet p-2.5 ${e.kind === "lab" ? "border-l-4 border-l-ultra-2" : "border-l-4 border-l-ultra"}`}>
      <p className="text-sm font-semibold leading-snug">{e.course_label}</p>
      <p className="text-xs text-ink-soft">
        {hm(e.starts_at)} – {hm(e.ends_at)}
        {e.room && <> · {e.room}</>}
        {e.kind === "lab" && <> · Lab</>}
      </p>
      {!compact && (
        <form action={deleteTimetableEntry.bind(null, e.id)} className="mt-1">
          <button className="text-[11px] text-ink-soft hover:text-margin hover:underline">Remove</button>
        </form>
      )}
    </div>
  );
}

export default async function TimetablePage({ searchParams }: PageProps<"/timetable">) {
  const query = await searchParams;
  const error = one(query.error);
  const notice = one(query.notice);
  const session = await getSession();

  if (!session) {
    return (
      <div className="pt-10">
        <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
          Timetable and <span className="ink-gradient">attendance</span>
        </h1>
        <p className="mt-3 max-w-xl text-lg text-ink-soft">
          Add your classes once, see what is next, and keep count of absences so you never cross FAST&apos;s 20%
          limit and get barred from a final.
        </p>
        <Link href="/login?next=/timetable" className="btn mt-6">
          Sign in to set up your timetable
        </Link>
      </div>
    );
  }

  const profile = session.profile;
  const [{ entries, marks }, roadmap] = await Promise.all([
    listTimetable(session.userId),
    isProgram(profile.program) ? listProgramRoadmap(profile.program) : Promise.resolve([]),
  ]);
  const mine = roadmap.filter((c) => c.semester === profile.current_semester);
  const today = todayInPakistan();
  const todays = entries.filter((e) => e.day === today.day);
  const markFor = (id: string) => marks.find((m) => m.entry_id === id && m.on_date === today.date);
  const next =
    todays.find((e) => e.starts_at.slice(0, 5) > today.time) ??
    entries.find((e) => e.day > today.day) ??
    entries[0];
  const summary = summarise(entries, marks);
  const days = DAYS.map((name, i) => ({ name, n: i + 1, items: entries.filter((e) => e.day === i + 1) })).filter(
    (d) => d.n <= 5 || d.items.length > 0,
  );

  return (
    <div className="pt-10">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
        Timetable and <span className="ink-gradient">attendance</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">
        FAST expects every class, and only up to 20% absence can be excused. Mark each class here and see how many
        you have left.
      </p>

      {error && (
        <p role="alert" className="mt-5 rounded border border-margin bg-sheet p-3 text-sm">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-5 rounded bg-hi p-3 text-sm font-medium">
          {notice}
        </p>
      )}

      {entries.length > 0 && (
        <section className="mt-8 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <div className="sheet sheet-tight p-5 pl-7">
            <h2 className="font-display text-xl font-bold">Today, {DAYS[today.day - 1]}</h2>
            {todays.length === 0 ? (
              <p className="mt-2 text-ink-soft">No classes today.</p>
            ) : (
              <ul className="mt-3 grid gap-2">
                {todays.map((e) => {
                  const m = markFor(e.id);
                  return (
                    <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rule p-3">
                      <span>
                        <span className="block font-semibold">{e.course_label}{e.kind === "lab" ? " Lab" : ""}</span>
                        <span className="text-sm text-ink-soft">
                          {hm(e.starts_at)} – {hm(e.ends_at)}
                          {e.room && <> · {e.room}</>}
                        </span>
                      </span>
                      <span className="flex gap-1.5">
                        <form action={markAttendance.bind(null, e.id, today.date, m?.present === true ? null : true)}>
                          <button
                            aria-pressed={m?.present === true}
                            className={`rounded border px-3 py-1.5 text-sm font-semibold ${m?.present === true ? "border-ok bg-ok text-white" : "border-rule hover:border-ok"}`}
                          >
                            Present
                          </button>
                        </form>
                        <form action={markAttendance.bind(null, e.id, today.date, m?.present === false ? null : false)}>
                          <button
                            aria-pressed={m?.present === false}
                            className={`rounded border px-3 py-1.5 text-sm font-semibold ${m?.present === false ? "border-margin bg-margin text-white" : "border-rule hover:border-margin"}`}
                          >
                            Absent
                          </button>
                        </form>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          {next && (
            <div className="sheet sheet-tight flex flex-col justify-center p-5 pl-7">
              <p className="text-sm text-ink-soft">Next class</p>
              <p className="mt-1 font-display text-2xl font-bold">{next.course_label}</p>
              <p className="text-ink-soft">
                {next.day === today.day ? "Today" : DAYS[next.day - 1]}, {hm(next.starts_at)}
                {next.room && <> in {next.room}</>}
              </p>
            </div>
          )}
        </section>
      )}

      {summary.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl font-bold">Absences left</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Counted over a {SEMESTER_WEEKS}-week semester, with {Math.round(ABSENCE_LIMIT * 100)}% allowed. Ask your
            teacher if a class was cancelled, since that changes the total.
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {summary.map((s) => {
              const tone = s.left < 0 ? "text-margin" : s.left <= 1 ? "text-ultra-2" : "text-ok";
              const pct = s.total ? Math.min(100, (s.absent / s.allowed) * 100) : 0;
              return (
                <li key={s.key} className="sheet sheet-tight p-4 pl-6">
                  <p className="font-semibold">
                    {s.label}
                    {s.kind === "lab" && <span className="ml-1 text-xs text-ink-soft">Lab</span>}
                  </p>
                  <p className={`stat-number mt-1 text-4xl tabular-nums ${tone}`}>
                    {s.left < 0 ? "Over" : s.left}
                  </p>
                  <p className="text-sm text-ink-soft">
                    {s.left < 0
                      ? `${-s.left} past the limit. Talk to your HoD about excusing absences.`
                      : `${s.left === 1 ? "absence" : "absences"} left of ${s.allowed}`}
                  </p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-rule">
                    <div className={`h-full ${s.left < 0 ? "bg-margin" : "bg-ultra"}`} style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-ink-soft">
                    {s.absent} absent, {s.present} present, {s.perWeek} a week
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold">Your week</h2>
        {entries.length === 0 ? (
          <p className="mt-2 text-ink-soft">Add your first class below. It takes a minute for the whole week.</p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {days.map((d) => (
              <div key={d.n}>
                <p className={`mb-2 text-sm font-bold ${d.n === today.day ? "text-ultra" : "text-ink-soft"}`}>{d.name}</p>
                <div className="grid gap-2">
                  {d.items.length === 0 ? <p className="text-xs text-ink-soft">Free</p> : d.items.map((e) => <ClassCard key={e.id} e={e} />)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-2">
        <form action={addTimetableEntry} className="sheet sheet-tight grid gap-3 p-5 pl-7 text-sm">
          <h2 className="font-display text-xl font-bold">Add a class</h2>
          <label className="grid gap-1">
            <span className="font-medium">Course</span>
            <input name="course" required list="my-courses" placeholder="Data Structures" className="field py-2" />
            <datalist id="my-courses">
              {mine.map((c) => (
                <option key={c.id} value={c.title} />
              ))}
            </datalist>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1">
              <span className="font-medium">Day</span>
              <select name="day" defaultValue="1" className="field py-2">
                {DAYS.map((d, i) => (
                  <option key={d} value={i + 1}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1">
              <span className="font-medium">Type</span>
              <select name="kind" defaultValue="lecture" className="field py-2">
                <option value="lecture">Lecture</option>
                <option value="lab">Lab</option>
              </select>
            </label>
            <label className="grid gap-1">
              <span className="font-medium">Starts</span>
              <input name="starts_at" type="time" required defaultValue="08:30" className="field py-2" />
            </label>
            <label className="grid gap-1">
              <span className="font-medium">Ends</span>
              <input name="ends_at" type="time" required defaultValue="09:50" className="field py-2" />
            </label>
          </div>
          <label className="grid gap-1">
            <span className="font-medium">Room</span>
            <input name="room" placeholder="C-301" className="field py-2" />
          </label>
          <button className="btn mt-1">Add class</button>
        </form>

        {entries.length > 0 && (
          <form action={markAttendanceForm} className="sheet sheet-tight grid content-start gap-3 p-5 pl-7 text-sm">
            <h2 className="font-display text-xl font-bold">Mark an earlier class</h2>
            <p className="text-ink-soft">Forgot a day? Mark it here.</p>
            <label className="grid gap-1">
              <span className="font-medium">Class</span>
              <select name="entry_id" required className="field py-2">
                {entries.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.course_label}
                    {e.kind === "lab" ? " Lab" : ""}, {DAYS[e.day - 1]} {hm(e.starts_at)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1">
              <span className="font-medium">Date</span>
              <input name="on_date" type="date" required max={today.date} defaultValue={today.date} className="field py-2" />
            </label>
            <div className="flex gap-2">
              <button name="present" value="yes" className="btn btn-quiet flex-1">
                I was there
              </button>
              <button name="present" value="no" className="btn flex-1">
                I missed it
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
