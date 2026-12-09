import type { Metadata } from "next";
import Link from "next/link";
import { CvBuilder } from "@/components/CvBuilder";
import { nowMs } from "@/lib/exams";
import { EVENT_KIND_LABELS, listEvents } from "@/lib/events";
import { getSession } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "CV builder and internships",
  description: "Build a one-page CV, get feedback on it, and find internships and job fairs for FAST-NUCES students.",
};

export default async function CvPage() {
  const [session, events] = await Promise.all([getSession(), listEvents()]);
  const now = nowMs();
  const openings = events.filter(
    (e) => e.status === "approved" && (e.kind === "internship" || e.kind === "job_fair") && new Date(e.ends_at ?? e.starts_at).getTime() > now - 86_400_000,
  );

  return (
    <div className="pt-10">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl print:hidden">
        CV and <span className="ink-gradient">internships</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft print:hidden">
        Build a clean one-page CV, get feedback on it, then apply to the openings below.
      </p>

      <div className="mt-8">
        <CvBuilder signedIn={Boolean(session)} />
      </div>

      <section className="mt-14 print:hidden">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">Internships and job fairs</h2>
            <p className="mt-1 text-sm text-ink-soft">Shared by students and checked by a reviewer before they appear.</p>
          </div>
          <Link href="/events#add" className="btn btn-quiet h-9 px-4 py-0 text-sm">
            Share an opening
          </Link>
        </div>
        {openings.length === 0 ? (
          <p className="sheet sheet-tight mt-4 p-5 text-ink-soft">Nothing open right now. Know of one? Share it and it will show here once approved.</p>
        ) : (
          <ul className="sheet mt-4 divide-y divide-rule">
            {openings.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3.5">
                <span className="w-24 shrink-0 text-xs font-semibold text-ink-soft">{EVENT_KIND_LABELS[e.kind] ?? e.kind}</span>
                <span className="min-w-0 flex-1">
                  <Link href={`/events/${e.id}`} className="font-semibold hover:underline">
                    {e.title}
                  </Link>
                  <span className="block text-sm text-ink-soft">
                    {e.kind === "internship" ? "Apply by " : ""}
                    {new Date(e.starts_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" })}
                    {e.campus && <> · {e.campus}</>}
                  </span>
                </span>
                {e.link && (
                  <a href={e.link} target="_blank" rel="noopener noreferrer" className="btn h-9 px-3 py-0 text-sm">
                    Apply
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
