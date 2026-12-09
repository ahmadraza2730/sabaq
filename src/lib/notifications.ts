import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Notice = {
  id: number;
  kind: "due" | "overdue" | "event" | "tip" | "review" | "system";
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
};

function when(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  const hours = Math.round(ms / 3_600_000);
  if (hours <= 0) return "now";
  if (hours < 24) return `in ${hours} ${hours === 1 ? "hour" : "hours"}`;
  const days = Math.round(hours / 24);
  return `in ${days} ${days === 1 ? "day" : "days"}`;
}

/**
 * Adds notices for anything that has come up since the last check: work due
 * in the next 48 hours, work that went overdue, and approved events starting
 * in the next three days. Each notice has a stable key, so it is only ever
 * created once.
 */
export async function refreshNotifications(userId: string) {
  const supabase = await createClient();
  const now = new Date();
  const soon = new Date(now.getTime() + 48 * 3_600_000).toISOString();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 3_600_000).toISOString();
  const eventsUntil = new Date(now.getTime() + 3 * 24 * 3_600_000).toISOString();

  const [{ data: tasks }, { data: events }] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, due_at, link")
      .eq("user_id", userId)
      .eq("done", false)
      .eq("other_section", false)
      .gte("due_at", weekAgo)
      .lte("due_at", soon),
    supabase
      .from("events")
      .select("id, title, starts_at, campus")
      .eq("status", "approved")
      .gte("starts_at", now.toISOString())
      .lte("starts_at", eventsUntil),
  ]);

  const rows: Record<string, unknown>[] = [];
  for (const t of tasks ?? []) {
    const due = t.due_at as string;
    const overdue = new Date(due) < now;
    rows.push({
      user_id: userId,
      key: `${overdue ? "overdue" : "due"}:${t.id}`,
      kind: overdue ? "overdue" : "due",
      title: overdue ? `Overdue: ${t.title}` : `Due ${when(due)}: ${t.title}`,
      body: new Date(due).toLocaleString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Karachi",
      }),
      link: "/tasks",
    });
  }
  for (const e of events ?? []) {
    rows.push({
      user_id: userId,
      key: `event:${e.id}`,
      kind: "event",
      title: `Coming up: ${e.title}`,
      body: [e.campus, new Date(e.starts_at as string).toLocaleDateString("en-GB", { day: "numeric", month: "short" })]
        .filter(Boolean)
        .join(", "),
      link: "/events",
    });
  }
  if (rows.length) {
    await supabase.from("notifications").upsert(rows, { onConflict: "user_id,key", ignoreDuplicates: true });
  }
}

export async function listNotifications(userId: string, limit = 20): Promise<{ items: Notice[]; unread: number }> {
  const supabase = await createClient();
  const [{ data }, { count }] = await Promise.all([
    supabase
      .from("notifications")
      .select("id, kind, title, body, link, read, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("read", false),
  ]);
  return { items: (data ?? []) as Notice[], unread: count ?? 0 };
}
