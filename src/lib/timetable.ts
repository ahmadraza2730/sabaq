import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Entry = {
  id: string;
  course_label: string;
  course_id: string | null;
  day: number; // 1 = Monday
  starts_at: string; // "08:30:00"
  ends_at: string;
  room: string | null;
  kind: "lecture" | "lab";
};

export type Mark = { id: string; entry_id: string; on_date: string; present: boolean };

export const SEMESTER_WEEKS = 16;
/** FAST: up to 20% absence may be condoned (Academic Rules 1.21). */
export const ABSENCE_LIMIT = 0.2;

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export async function listTimetable(userId: string): Promise<{ entries: Entry[]; marks: Mark[] }> {
  const supabase = await createClient();
  const [{ data: entries }, { data: marks }] = await Promise.all([
    supabase
      .from("timetable_entries")
      .select("id, course_label, course_id, day, starts_at, ends_at, room, kind")
      .eq("user_id", userId)
      .order("day")
      .order("starts_at"),
    supabase
      .from("attendance_marks")
      .select("id, entry_id, on_date, present")
      .eq("user_id", userId)
      .order("on_date", { ascending: false })
      .limit(2000),
  ]);
  return { entries: (entries ?? []) as Entry[], marks: (marks ?? []) as Mark[] };
}

/** Today's date and weekday in Pakistan, whatever the server's time zone. */
export function todayInPakistan() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday")) + 1;
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    day: weekday,
    time: `${get("hour").replace("24", "00")}:${get("minute")}`,
  };
}

export type AttendanceSummary = {
  key: string;
  label: string;
  kind: "lecture" | "lab";
  perWeek: number;
  total: number;
  allowed: number;
  absent: number;
  present: number;
  left: number;
};

/** Per course (and lab separately): how many absences are left before the limit. */
export function summarise(entries: Entry[], marks: Mark[]): AttendanceSummary[] {
  const byEntry = new Map(entries.map((e) => [e.id, e]));
  const groups = new Map<string, AttendanceSummary>();
  for (const e of entries) {
    const key = `${e.course_label.toLowerCase()}|${e.kind}`;
    const g = groups.get(key) ?? {
      key,
      label: e.course_label,
      kind: e.kind,
      perWeek: 0,
      total: 0,
      allowed: 0,
      absent: 0,
      present: 0,
      left: 0,
    };
    g.perWeek++;
    groups.set(key, g);
  }
  for (const m of marks) {
    const e = byEntry.get(m.entry_id);
    if (!e) continue;
    const g = groups.get(`${e.course_label.toLowerCase()}|${e.kind}`);
    if (!g) continue;
    if (m.present) g.present++;
    else g.absent++;
  }
  for (const g of groups.values()) {
    g.total = g.perWeek * SEMESTER_WEEKS;
    g.allowed = Math.floor(g.total * ABSENCE_LIMIT);
    g.left = g.allowed - g.absent;
  }
  return [...groups.values()].sort((a, b) => a.left - b.left || a.label.localeCompare(b.label));
}
