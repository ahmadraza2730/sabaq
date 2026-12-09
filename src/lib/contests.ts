export type Contest = {
  site: "LeetCode" | "Codeforces" | "CodeChef" | "AtCoder";
  name: string;
  url: string;
  start: number; // ms
  minutes: number;
};

const HOUR = 3_600_000;
const REVALIDATE = { next: { revalidate: 3600 } } as const;

async function codeforces(): Promise<Contest[]> {
  const res = await fetch("https://codeforces.com/api/contest.list?gym=false", { ...REVALIDATE, signal: AbortSignal.timeout(8000) });
  const data = (await res.json()) as { status: string; result: { id: number; name: string; phase: string; startTimeSeconds?: number; durationSeconds: number }[] };
  if (data.status !== "OK") return [];
  return data.result
    .filter((c) => c.phase === "BEFORE" && c.startTimeSeconds)
    .map((c) => ({
      site: "Codeforces" as const,
      name: c.name,
      url: `https://codeforces.com/contests/${c.id}`,
      start: c.startTimeSeconds! * 1000,
      minutes: Math.round(c.durationSeconds / 60),
    }));
}

async function codechef(): Promise<Contest[]> {
  const res = await fetch("https://www.codechef.com/api/list/contests/all?sort_by=START&sorting_order=asc&offset=0&mode=all", {
    ...REVALIDATE,
    signal: AbortSignal.timeout(8000),
    headers: { accept: "application/json" },
  });
  const data = (await res.json()) as {
    future_contests?: { contest_code: string; contest_name: string; contest_start_date_iso: string; contest_duration: string }[];
  };
  return (data.future_contests ?? []).map((c) => ({
    site: "CodeChef" as const,
    name: c.contest_name,
    url: `https://www.codechef.com/${c.contest_code}`,
    start: new Date(c.contest_start_date_iso).getTime(),
    minutes: Number(c.contest_duration) || 120,
  }));
}

async function leetcodeLive(): Promise<Contest[]> {
  const res = await fetch("https://leetcode.com/graphql", {
    method: "POST",
    ...REVALIDATE,
    signal: AbortSignal.timeout(8000),
    headers: { "content-type": "application/json", referer: "https://leetcode.com/contest/" },
    body: JSON.stringify({ query: "{ upcomingContests { title titleSlug startTime duration } }" }),
  });
  const data = (await res.json()) as { data?: { upcomingContests?: { title: string; titleSlug: string; startTime: number; duration: number }[] } };
  return (data.data?.upcomingContests ?? []).map((c) => ({
    site: "LeetCode" as const,
    name: c.title,
    url: `https://leetcode.com/contest/${c.titleSlug}`,
    start: c.startTime * 1000,
    minutes: Math.round(c.duration / 60),
  }));
}

/**
 * LeetCode's fixed schedule, used if its API refuses us: a Weekly Contest
 * every Sunday at 02:30 UTC.
 */
function leetcodeSchedule(now: number): Contest[] {
  const out: Contest[] = [];
  const weeklyRef = Date.UTC(2025, 0, 5, 2, 30); // Weekly Contest 431
  const week = 7 * 24 * HOUR;
  let n = Math.ceil((now - weeklyRef) / week);
  for (let k = 0; k < 4; k++, n++) {
    out.push({ site: "LeetCode", name: `Weekly Contest ${431 + n}`, url: `https://leetcode.com/contest/weekly-contest-${431 + n}`, start: weeklyRef + n * week, minutes: 90 });
  }
  return out;
}

async function safe(fn: () => Promise<Contest[]>) {
  try {
    return await fn();
  } catch (error) {
    console.error("Contest source failed", error);
    return null;
  }
}

export async function listContests(now: number) {
  const [lc, cf, cc] = await Promise.all([safe(leetcodeLive), safe(codeforces), safe(codechef)]);
  const leetcode = lc && lc.length ? lc : leetcodeSchedule(now);
  const all = [...leetcode, ...(cf ?? []), ...(cc ?? [])]
    .filter((c) => c.start + c.minutes * 60_000 > now && c.start < now + 45 * 24 * HOUR)
    .sort((a, b) => a.start - b.start);
  return { contests: all, failed: [cf ? null : "Codeforces", cc ? null : "CodeChef"].filter(Boolean) as string[] };
}

function stamp(ms: number) {
  return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function contestCalendarUrl(c: Contest) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${c.site}: ${c.name}`,
    dates: `${stamp(c.start)}/${stamp(c.start + c.minutes * 60_000)}`,
    details: c.url,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
