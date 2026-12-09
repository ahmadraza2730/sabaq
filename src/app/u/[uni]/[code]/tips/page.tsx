import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { one } from "@/components/ErrorNote";
import { addCourseTip, deleteCourseTip } from "@/app/tool-actions";
import { getCourse } from "@/lib/data";
import { createClient, getSession } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/config";
import { formatDate } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = PageProps<"/u/[uni]/[code]/tips">;

type Tip = {
  id: string;
  author_id: string;
  workload: number;
  difficulty: number;
  body: string;
  taken: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { uni, code } = await params;
  const course = await getCourse(uni, code);
  return { title: course ? `${course.code} tips from seniors` : "Tips" };
}

const LEVELS = ["", "Very light", "Light", "Moderate", "Heavy", "Very heavy"];
const HARD = ["", "Easy", "Fair", "Moderate", "Hard", "Very hard"];

function Meter({ value, label }: { value: number; label: string }) {
  return (
    <span className="flex items-center gap-2 text-xs text-ink-soft">
      <span className="w-16">{label}</span>
      <span className="flex gap-0.5" aria-label={`${label} ${value.toFixed(1)} of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={`h-2 w-4 rounded-sm ${n <= Math.round(value) ? "bg-[linear-gradient(90deg,var(--color-ultra),var(--color-ultra-2))]" : "bg-rule"}`}
          />
        ))}
      </span>
    </span>
  );
}

export default async function CourseTipsPage({ params, searchParams }: Props) {
  const { uni, code } = await params;
  const query = await searchParams;
  const course = await getCourse(uni, code);
  if (!course) notFound();
  const path = `/u/${course.university_slug}/${course.code}/tips`;
  const session = await getSession();

  let tips: Tip[] = [];
  if (isConfigured) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("course_tips")
      .select("id, author_id, workload, difficulty, body, taken, status, created_at")
      .eq("course_id", course.id)
      .order("created_at", { ascending: false })
      .limit(100);
    tips = (data ?? []) as Tip[];
  }
  const approved = tips.filter((t) => t.status === "approved");
  const mine = tips.filter((t) => t.status !== "approved" && t.author_id === session?.userId);
  const avg = (k: "workload" | "difficulty") =>
    approved.length ? approved.reduce((s, t) => s + t[k], 0) / approved.length : 0;

  const error = one(query.error);
  const notice = one(query.notice);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <div>
        {approved.length > 0 ? (
          <div className="sheet sheet-tight mb-6 flex flex-wrap items-center gap-x-8 gap-y-3 p-4 pl-6">
            <p>
              <span className="stat-number ink-gradient text-3xl">{approved.length}</span>
              <span className="ml-2 text-sm text-ink-soft">{approved.length === 1 ? "tip" : "tips"} from seniors</span>
            </p>
            <div className="grid gap-1">
              <Meter value={avg("workload")} label="Workload" />
              <Meter value={avg("difficulty")} label="Difficulty" />
            </div>
          </div>
        ) : (
          <div className="sheet sheet-tight mb-6 p-5 pl-7">
            <p className="font-semibold">No tips for {course.code} yet</p>
            <p className="mt-1 text-sm text-ink-soft">
              Took this course already? A few lines on what to focus on can save the next batch a lot of stress.
            </p>
          </div>
        )}

        {mine.map((t) => (
          <article key={t.id} className="mb-3 rounded-lg border border-dashed border-rule p-4 text-sm">
            <p className="text-xs font-semibold text-ink-soft">
              Your tip · {t.status === "pending" ? "waiting for review" : "not published"}
            </p>
            <p className="mt-1 whitespace-pre-wrap">{t.body}</p>
            <form action={deleteCourseTip.bind(null, t.id, path)} className="mt-2">
              <button className="text-xs text-ink-soft hover:text-margin hover:underline">Delete</button>
            </form>
          </article>
        ))}

        <ul className="grid gap-3">
          {approved.map((t) => (
            <li key={t.id} className="sheet sheet-tight p-4 pl-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  <span className="rounded border border-rule px-1.5 py-0.5 text-ink-soft">Workload: {LEVELS[t.workload]}</span>
                  <span className="rounded border border-rule px-1.5 py-0.5 text-ink-soft">{HARD[t.difficulty]}</span>
                  {t.taken && <span className="rounded border border-rule px-1.5 py-0.5 text-ink-soft">Took it {t.taken}</span>}
                </span>
                <span className="text-xs text-ink-soft">{formatDate(t.created_at)}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap">{t.body}</p>
              {t.author_id === session?.userId && (
                <form action={deleteCourseTip.bind(null, t.id, path)} className="mt-2">
                  <button className="text-xs text-ink-soft hover:text-margin hover:underline">Delete my tip</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </div>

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
          <form action={addCourseTip.bind(null, course.id, path)} className="sheet sheet-tight grid gap-3 p-5 pl-7 text-sm">
            <h2 className="font-display text-lg font-bold">Share a tip</h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1">
                <span className="font-medium">Workload</span>
                <select name="workload" defaultValue="3" className="field py-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}. {LEVELS[n]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1">
                <span className="font-medium">Difficulty</span>
                <select name="difficulty" defaultValue="3" className="field py-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}. {HARD[n]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="grid gap-1">
              <span className="font-medium">When you took it</span>
              <input name="taken" placeholder="Fall 2025" maxLength={30} className="field py-2" />
            </label>
            <label className="grid gap-1">
              <span className="font-medium">Your advice</span>
              <textarea
                name="body"
                required
                minLength={30}
                maxLength={1500}
                rows={6}
                placeholder="What to focus on, which topics come in the exams, how to prepare for the labs, which resources helped…"
                className="field"
              />
            </label>
            <p className="text-xs text-ink-soft">
              Keep it about the course, not about teachers: tips that name or rate a teacher are not published.
              Tips are checked before they go live.
            </p>
            <button className="btn">Submit tip</button>
          </form>
        ) : (
          <div className="sheet sheet-tight p-5 pl-7 text-sm">
            <p className="font-semibold">Took {course.code}?</p>
            <p className="mt-1 text-ink-soft">Sign in to leave a tip for the next batch.</p>
            <Link href={`/login?next=${encodeURIComponent(path)}`} className="btn mt-3">
              Sign in
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
