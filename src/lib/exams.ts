import { createClient } from "@/lib/supabase/server";

export type Exam = {
  id: string;
  course: string;
  course_slug: string | null;
  kind: string;
  starts_at: string;
  room: string | null;
};

export async function listExams(): Promise<Exam[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("exams")
    .select("id, course, course_slug, kind, starts_at, room")
    .order("starts_at")
    .limit(60);
  return (data ?? []) as Exam[];
}

/** A date as YYYY-MM-DD in Pakistan time. */
export function pkDay(d: Date) {
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
}

function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00:00+05:00`);
  d.setDate(d.getDate() + n);
  return pkDay(d);
}

export type PlanDay = {
  day: string;
  exam: Exam | null;
  task: "notes" | "papers" | "mock" | "exam" | "rest";
  daysLeft: number;
};

/**
 * One study focus per day until the last paper: always the next paper coming
 * up, notes first, then past papers, then a timed mock the day before.
 */
export function revisionPlan(exams: Exam[], today: string, horizon = 28): PlanDay[] {
  const upcoming = exams.filter((e) => pkDay(new Date(e.starts_at)) >= today);
  if (!upcoming.length) return [];
  const last = pkDay(new Date(upcoming[upcoming.length - 1].starts_at));
  const plan: PlanDay[] = [];
  for (let i = 0; i < horizon; i++) {
    const day = addDays(today, i);
    if (day > last) break;
    const onDay = upcoming.find((e) => pkDay(new Date(e.starts_at)) === day);
    const next = upcoming.find((e) => pkDay(new Date(e.starts_at)) > day) ?? null;
    if (onDay) {
      plan.push({ day, exam: onDay, task: "exam", daysLeft: 0 });
      continue;
    }
    if (!next) {
      plan.push({ day, exam: null, task: "rest", daysLeft: 0 });
      continue;
    }
    const nextDay = pkDay(new Date(next.starts_at));
    const daysLeft = Math.round((new Date(`${nextDay}T12:00:00Z`).getTime() - new Date(`${day}T12:00:00Z`).getTime()) / 86_400_000);
    plan.push({ day, exam: next, task: daysLeft <= 1 ? "mock" : daysLeft <= 3 ? "papers" : "notes", daysLeft });
  }
  return plan;
}

/** The current time; kept out of components so rendering stays pure. */
export function nowMs() {
  return Date.now();
}
