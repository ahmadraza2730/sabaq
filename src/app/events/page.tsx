import type { Metadata } from "next";
import Link from "next/link";
import { one } from "@/components/ErrorNote";
import { deleteEvent, submitEvent } from "@/app/tool-actions";
import { EVENT_KIND_LABELS, googleCalendarUrl, listEvents, type CampusEvent } from "@/lib/events";
import { getSession } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Events and opportunities",
  description: "Competitions, hackathons, workshops, job fairs and internships for FAST-NUCES students, with one-tap calendar sync.",
};

const CAMPUSES = ["Islamabad", "Lahore", "Karachi", "Peshawar", "Chiniot-Faisalabad", "Multan", "Online"];

// The big student-run events. Dates are announced by the organisers each year.
const FLAGSHIPS = [
  { name: "NaSCon", campus: "Islamabad", text: "National Solutions Convention: coding, robotics, business and creative competitions over three days, usually in spring." },
  { name: "SOFTEC", campus: "Lahore", text: "Pakistan's long-running student software exhibition and competition, with software, engineering and gaming tracks." },
  { name: "PROCOM", campus: "Karachi", text: "FAST Karachi's annual IT and business event, with competitions, talks and a big industry turnout." },
];

function fmt(e: CampusEvent) {
  const start = new Date(e.starts_at);
  const day = start.toLocaleDateString("en-GB", { timeZone: "Asia/Karachi", weekday: "short", day: "numeric", month: "short" });
  const time = start.toLocaleTimeString("en-GB", { timeZone: "Asia/Karachi", hour: "numeric", minute: "2-digit", hour12: true });
  const end = e.ends_at
    ? new Date(e.ends_at).toLocaleDateString("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "short" })
    : null;
  return { day, time, end, month: start.toLocaleDateString("en-GB", { timeZone: "Asia/Karachi", month: "short" }), date: start.toLocaleDateString("en-GB", { timeZone: "Asia/Karachi", day: "numeric" }) };
}

function EventCard({ e, mine }: { e: CampusEvent; mine: boolean }) {
  const f = fmt(e);
  return (
    <li className="sheet sheet-tight grid grid-cols-[4rem_1fr] gap-4 p-4 pl-6">
      <div className="grid h-16 place-items-center rounded-lg bg-[linear-gradient(135deg,var(--color-ultra),var(--color-ultra-2))] text-white">
        <span className="text-center leading-tight">
          <span className="block text-xs font-semibold uppercase">{f.month}</span>
          <span className="block font-display text-2xl font-extrabold">{f.date}</span>
        </span>
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
          <span className="rounded border border-margin/40 px-1.5 py-0.5 text-margin">{EVENT_KIND_LABELS[e.kind] ?? e.kind}</span>
          {e.campus && <span className="rounded border border-rule px-1.5 py-0.5 text-ink-soft">{e.campus}</span>}
          {e.status !== "approved" && <span className="rounded border border-rule px-1.5 py-0.5 text-ink-soft">Waiting for review</span>}
        </div>
        <p className="mt-1 font-display text-lg font-bold leading-snug">{e.title}</p>
        <p className="text-sm text-ink-soft">
          {f.day}, {f.time}
          {f.end && f.end !== f.day ? ` to ${f.end}` : ""}
          {e.location && <> · {e.location}</>}
        </p>
        {e.description && <p className="mt-2 text-sm">{e.description}</p>}
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {e.link && (
            <a href={e.link} target="_blank" rel="noopener noreferrer" className="btn h-8 px-3 py-0">
              Details and registration
            </a>
          )}
          {e.status === "approved" && (
            <>
              <a href={googleCalendarUrl(e)} target="_blank" rel="noopener noreferrer" className="btn btn-quiet h-8 px-3 py-0">
                Add to Google Calendar
              </a>
              <a href={`/events/${e.id}/ics`} className="btn btn-quiet h-8 px-3 py-0">
                .ics
              </a>
            </>
          )}
          {mine && (
            <form action={deleteEvent.bind(null, e.id)}>
              <button className="h-8 px-2 text-xs text-ink-soft hover:text-margin hover:underline">Delete</button>
            </form>
          )}
        </div>
      </div>
    </li>
  );
}

export default async function EventsPage({ searchParams }: PageProps<"/events">) {
  const query = await searchParams;
  const [session, events] = await Promise.all([getSession(), listEvents()]);
  const campus = one(query.campus);
  const kind = one(query.kind);
  const now = Date.now();
  const visible = events.filter(
    (e) => (!campus || e.campus === campus) && (!kind || e.kind === kind),
  );
  const upcoming = visible.filter((e) => new Date(e.ends_at ?? e.starts_at).getTime() >= now - 12 * 3_600_000);
  const past = visible.filter((e) => !upcoming.includes(e)).reverse();
  const error = one(query.error);
  const notice = one(query.notice);
  const link = (p: Record<string, string | undefined>) => {
    const qs = new URLSearchParams(Object.entries({ campus, kind, ...p }).filter(([, v]) => v) as [string, string][]);
    return `/events${qs.size ? `?${qs}` : ""}`;
  };

  return (
    <div className="pt-10">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
        Events and <span className="ink-gradient">opportunities</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">
        Competitions, hackathons, workshops, job fairs and internships for FAST students. Add any of them to your
        calendar in one tap.
      </p>

      <nav aria-label="Filter events" className="mt-6 grid gap-2 text-sm">
        <div className="flex flex-wrap gap-1.5">
          <Link href={link({ campus: undefined })} className={`rounded border px-2.5 py-1 font-semibold ${!campus ? "border-transparent bg-ink text-sheet" : "border-rule bg-sheet hover:border-ultra"}`}>
            All campuses
          </Link>
          {CAMPUSES.map((c) => (
            <Link key={c} href={link({ campus: c })} className={`rounded border px-2.5 py-1 font-semibold ${campus === c ? "border-transparent bg-ink text-sheet" : "border-rule bg-sheet hover:border-ultra"}`}>
              {c}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Link href={link({ kind: undefined })} className={`rounded border px-2.5 py-1 font-semibold ${!kind ? "border-transparent bg-ink text-sheet" : "border-rule bg-sheet hover:border-ultra"}`}>
            Everything
          </Link>
          {Object.entries(EVENT_KIND_LABELS).map(([k, label]) => (
            <Link key={k} href={link({ kind: k })} className={`rounded border px-2.5 py-1 font-semibold ${kind === k ? "border-transparent bg-ink text-sheet" : "border-rule bg-sheet hover:border-ultra"}`}>
              {label}
            </Link>
          ))}
        </div>
      </nav>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <section>
          <h2 className="font-display text-2xl font-bold">Coming up</h2>
          {upcoming.length === 0 ? (
            <p className="mt-3 text-ink-soft">
              Nothing on the calendar{campus ? ` for ${campus}` : ""} yet. Know of one? Add it, and it goes up once a
              reviewer checks it.
            </p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {upcoming.map((e) => (
                <EventCard key={e.id} e={e} mine={e.submitted_by === session?.userId} />
              ))}
            </ul>
          )}

          <h2 className="mt-12 font-display text-2xl font-bold">FAST&apos;s flagship events</h2>
          <p className="mt-1 text-sm text-ink-soft">2027 dates are not announced yet. They go on the calendar as soon as the organisers publish them.</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {FLAGSHIPS.map((f) => (
              <li key={f.name} className="lift sheet sheet-tight p-4 pl-6">
                <p className="font-display text-xl font-extrabold ink-gradient">{f.name}</p>
                <p className="text-xs font-semibold text-ink-soft">FAST {f.campus}</p>
                <p className="mt-2 text-sm text-ink-soft">{f.text}</p>
              </li>
            ))}
          </ul>

          {past.length > 0 && (
            <details className="mt-10">
              <summary className="cursor-pointer font-semibold">Past events ({past.length})</summary>
              <ul className="mt-3 grid gap-3">
                {past.map((e) => (
                  <EventCard key={e.id} e={e} mine={false} />
                ))}
              </ul>
            </details>
          )}
        </section>

        <aside>
          {error && (
            <p role="alert" className="mb-3 rounded border border-margin bg-sheet p-3 text-sm">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="mb-3 rounded bg-hi p-3 text-sm font-medium">
              {notice}
            </p>
          )}
          {session ? (
            <form action={submitEvent} className="sheet sheet-tight grid gap-3 p-5 pl-7 text-sm lg:sticky lg:top-20">
              <h2 className="font-display text-lg font-bold">Add an event</h2>
              <label className="grid gap-1">
                <span className="font-medium">Title</span>
                <input name="title" required minLength={4} maxLength={120} placeholder="ACM speed programming contest" className="field py-2" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="grid gap-1">
                  <span className="font-medium">Type</span>
                  <select name="kind" defaultValue="competition" className="field py-2">
                    {Object.entries(EVENT_KIND_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1">
                  <span className="font-medium">Campus</span>
                  <select name="campus" defaultValue="" className="field py-2">
                    <option value="">Any</option>
                    {[...CAMPUSES, "Other"].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1">
                  <span className="font-medium">Date</span>
                  <input name="date" type="date" required className="field py-2" />
                </label>
                <label className="grid gap-1">
                  <span className="font-medium">Time</span>
                  <input name="time" type="time" defaultValue="10:00" className="field py-2" />
                </label>
              </div>
              <label className="grid gap-1">
                <span className="font-medium">Ends on (for multi-day events)</span>
                <input name="end_date" type="date" className="field py-2" />
              </label>
              <label className="grid gap-1">
                <span className="font-medium">Where</span>
                <input name="location" maxLength={120} placeholder="CS Auditorium" className="field py-2" />
              </label>
              <label className="grid gap-1">
                <span className="font-medium">Link to details or registration</span>
                <input name="link" type="url" placeholder="https://" className="field py-2" />
              </label>
              <label className="grid gap-1">
                <span className="font-medium">About it</span>
                <textarea name="description" rows={3} maxLength={1000} className="field" />
              </label>
              <p className="text-xs text-ink-soft">Times are Pakistan time. A reviewer checks each event before it goes up.</p>
              <button className="btn">Submit event</button>
            </form>
          ) : (
            <div className="sheet sheet-tight p-5 pl-7 text-sm">
              <p className="font-semibold">Running an event?</p>
              <p className="mt-1 text-ink-soft">Sign in to add it to the calendar.</p>
              <Link href="/login?next=/events" className="btn mt-3">
                Sign in
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
