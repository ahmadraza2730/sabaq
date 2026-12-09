import type { Metadata } from "next";
import { contestCalendarUrl, listContests, type Contest } from "@/lib/contests";
import { nowMs } from "@/lib/exams";

export const revalidate = 1800;
export const metadata: Metadata = {
  title: "Coding contest calendar",
  description: "Upcoming LeetCode, Codeforces and CodeChef contests in Pakistan time, with one-tap calendar links.",
};

const SITE_TONE: Record<Contest["site"], string> = {
  LeetCode: "border-hi/70 text-ink",
  Codeforces: "border-ultra/60 text-ultra",
  CodeChef: "border-ultra-2/60 text-ultra-2",
  AtCoder: "border-rule text-ink-soft",
};

function when(ms: number) {
  return new Date(ms).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Karachi",
  });
}

function length(minutes: number) {
  if (minutes >= 24 * 60) return `${Math.round(minutes / 1440)} days`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
}

export default async function ContestsPage() {
  const now = nowMs();
  const { contests, failed } = await listContests(now);

  return (
    <div className="pt-10">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
        Contest <span className="ink-gradient">calendar</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">
        Upcoming LeetCode, Codeforces and CodeChef contests, in Pakistan time. Add any of them to your calendar in one tap.
      </p>

      {contests.length === 0 ? (
        <p className="sheet sheet-tight mt-8 p-5 text-ink-soft">Could not load contests right now. Try again in a few minutes.</p>
      ) : (
        <ul className="sheet mt-8 divide-y divide-rule">
          {contests.map((c) => {
            const live = c.start <= now;
            return (
              <li key={`${c.site}-${c.url}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5">
                <span className={`w-24 shrink-0 rounded border px-2 py-0.5 text-center text-xs font-bold ${SITE_TONE[c.site]}`}>{c.site}</span>
                <span className="min-w-0 flex-1">
                  <a href={c.url} target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline">
                    {c.name}
                  </a>
                  <span className="block text-sm text-ink-soft">
                    {live ? <span className="font-semibold text-ok">Running now</span> : when(c.start)} · {length(c.minutes)}
                  </span>
                </span>
                {!live && (
                  <a href={contestCalendarUrl(c)} target="_blank" rel="noopener noreferrer" className="btn btn-quiet h-9 px-3 py-0 text-sm">
                    Add to calendar
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {failed.length > 0 && <p className="mt-3 text-sm text-ink-soft">{failed.join(" and ")} did not answer just now, so their contests are missing.</p>}
    </div>
  );
}
