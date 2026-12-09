import type { Metadata } from "next";
import Link from "next/link";
import { setLeaderboardVisibility } from "@/app/tool-actions";
import { isConfigured } from "@/lib/config";
import { listProblems } from "@/lib/practice";
import { createClient, getSession } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Practice leaderboard" };

type Row = { display_name: string; solved: number; last_solved: string; is_me: boolean };

export default async function LeaderboardPage() {
  const session = await getSession();
  let rows: Row[] = [];
  let showing = true;
  if (isConfigured) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("practice_leaderboard", { max_rows: 50 });
    rows = (data ?? []) as Row[];
    if (session) {
      const { data: me } = await supabase.from("profiles").select("show_on_leaderboard").eq("id", session.userId).maybeSingle();
      showing = (me?.show_on_leaderboard as boolean | undefined) ?? true;
    }
  }
  const total = listProblems().length;

  return (
    <div className="mx-auto max-w-3xl pt-10">
      <Link href="/practice" className="ink-link text-sm text-ink-soft">
        Coding practice
      </Link>
      <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
        Practice <span className="ink-gradient">leaderboard</span>
      </h1>
      <p className="mt-3 text-lg text-ink-soft">
        Most problems solved out of {total}. Ties go to whoever got there first. Only first names and last initials are
        shown.
      </p>

      <ol className="sheet mt-8">
        {rows.length === 0 && (
          <li className="line">
            <span className="in-margin" />
            <span className="text-ink-soft">No one has solved a problem yet. Be the first.</span>
          </li>
        )}
        {rows.map((r, i) => (
          <li key={`${r.display_name}-${i}`} className={`line ${r.is_me ? "bg-[color-mix(in_srgb,var(--color-ultra)_8%,transparent)]" : ""}`}>
            <span className={`in-margin font-display text-xl font-extrabold tabular-nums ${i < 3 ? "ink-gradient" : "text-ink-soft"}`}>
              {i + 1}
            </span>
            <span className="flex items-center justify-between gap-4">
              <span className="font-semibold">
                {r.display_name || "A student"}
                {r.is_me && <span className="ml-2 text-xs font-normal text-ink-soft">you</span>}
              </span>
              <span className="text-sm tabular-nums">
                <span className="font-bold">{r.solved}</span> <span className="text-ink-soft">solved</span>
              </span>
            </span>
          </li>
        ))}
      </ol>

      {session && (
        <form action={setLeaderboardVisibility.bind(null, !showing)} className="mt-6 flex flex-wrap items-center gap-3 text-sm">
          <span className="text-ink-soft">
            {showing ? "You are shown on the leaderboard." : "You are hidden from the leaderboard; only you see your row."}
          </span>
          <button className="btn btn-quiet h-9 px-3 py-0">{showing ? "Hide me" : "Show me"}</button>
        </form>
      )}
    </div>
  );
}
