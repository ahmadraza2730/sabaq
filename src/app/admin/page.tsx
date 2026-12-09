import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { reviewResource } from "@/app/actions";
import { reviewCourseTip, reviewEvent } from "@/app/tool-actions";
import { createClient } from "@/lib/supabase/server";
import { listPending } from "@/lib/data";
import { getSession } from "@/lib/supabase/server";
import { TYPE_LABELS } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Review queue" };

export default async function AdminPage() {
  const session = await getSession();
  if (!session || session.profile.role !== "admin") notFound();

  const pending = await listPending();
  const supabase = await createClient();
  const [{ data: tipRows }, { data: eventRows }] = await Promise.all([
    supabase
      .from("course_tips")
      .select("id, body, workload, difficulty, taken, created_at, courses(code, title)")
      .eq("status", "pending")
      .order("created_at")
      .limit(100),
    supabase
      .from("events")
      .select("id, title, kind, starts_at, campus, location, link, description")
      .eq("status", "pending")
      .order("created_at")
      .limit(100),
  ]);
  type TipRow = { id: string; body: string; workload: number; difficulty: number; taken: string | null; courses: { code: string; title: string } | null };
  type EventRow = { id: string; title: string; kind: string; starts_at: string; campus: string | null; location: string | null; link: string | null; description: string | null };
  const tips = (tipRows ?? []) as unknown as TipRow[];
  const events = (eventRows ?? []) as EventRow[];

  return (
    <>
      <h1 className="pt-8 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
        Review queue
      </h1>
      <p className="mt-2 text-ink-soft">
        Open each file before approving it. Approved files appear on the course
        page straight away.
      </p>

      <ul className="sheet mt-8">
        {pending.length === 0 && (
          <li className="line">
            <span className="in-margin" />
            <span>Nothing is waiting for review.</span>
          </li>
        )}
        {pending.map((resource) => (
          <li key={resource.id} className="line">
            <span className="in-margin text-sm font-semibold tabular-nums text-ink-soft">
              {resource.course_code}
            </span>
            <span className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <span>
                <a href={`/r/${resource.id}`} className="font-medium underline">
                  {resource.title}
                </a>
                <span className="block text-sm text-ink-soft">
                  {TYPE_LABELS[resource.type]}
                  {resource.year ? `, ${resource.year}` : ""}, from{" "}
                  {resource.uploader_name || "a student"}, {resource.file_name}
                </span>
              </span>
              <span className="flex gap-2">
                <form action={reviewResource.bind(null, resource.id, "approved")}>
                  <button className="btn">Approve</button>
                </form>
                <form action={reviewResource.bind(null, resource.id, "rejected")}>
                  <button className="btn btn-quiet">Reject</button>
                </form>
              </span>
            </span>
          </li>
        ))}
      </ul>

      <h2 className="mt-12 font-display text-2xl font-bold">Course tips</h2>
      <p className="mt-1 text-sm text-ink-soft">Reject tips that name, rate or insult a teacher or student.</p>
      <ul className="sheet mt-4">
        {tips.length === 0 && (
          <li className="line">
            <span className="in-margin" />
            <span>No tips waiting.</span>
          </li>
        )}
        {tips.map((t) => (
          <li key={t.id} className="line">
            <span className="in-margin text-sm font-semibold text-ink-soft">{t.courses?.code}</span>
            <span className="grid gap-2">
              <span className="text-xs text-ink-soft">
                Workload {t.workload}/5, difficulty {t.difficulty}/5{t.taken ? `, took it ${t.taken}` : ""}
              </span>
              <span className="whitespace-pre-wrap">{t.body}</span>
              <span className="flex gap-2">
                <form action={reviewCourseTip.bind(null, t.id, "approved")}>
                  <button className="btn h-9 px-3 py-0">Publish</button>
                </form>
                <form action={reviewCourseTip.bind(null, t.id, "rejected")}>
                  <button className="btn btn-quiet h-9 px-3 py-0">Reject</button>
                </form>
              </span>
            </span>
          </li>
        ))}
      </ul>

      <h2 className="mt-12 font-display text-2xl font-bold">Events</h2>
      <p className="mt-1 text-sm text-ink-soft">Check the date and the link before publishing.</p>
      <ul className="sheet mt-4">
        {events.length === 0 && (
          <li className="line">
            <span className="in-margin" />
            <span>No events waiting.</span>
          </li>
        )}
        {events.map((e) => (
          <li key={e.id} className="line">
            <span className="in-margin text-sm font-semibold text-ink-soft">{e.kind.replace("_", " ")}</span>
            <span className="grid gap-1">
              <span className="font-semibold">{e.title}</span>
              <span className="text-sm text-ink-soft">
                {new Date(e.starts_at).toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" })}
                {e.campus ? `, ${e.campus}` : ""}
                {e.location ? `, ${e.location}` : ""}
              </span>
              {e.description && <span className="whitespace-pre-wrap text-sm">{e.description}</span>}
              {e.link && (
                <a href={e.link} target="_blank" rel="noopener noreferrer" className="break-all text-sm underline">
                  {e.link}
                </a>
              )}
              <span className="mt-1 flex gap-2">
                <form action={reviewEvent.bind(null, e.id, "approved")}>
                  <button className="btn h-9 px-3 py-0">Publish</button>
                </form>
                <form action={reviewEvent.bind(null, e.id, "rejected")}>
                  <button className="btn btn-quiet h-9 px-3 py-0">Reject</button>
                </form>
              </span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
