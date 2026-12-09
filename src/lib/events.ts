import "server-only";
import { isConfigured } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";

export type CampusEvent = {
  id: string;
  title: string;
  kind: string;
  starts_at: string;
  ends_at: string | null;
  campus: string | null;
  location: string | null;
  link: string | null;
  description: string | null;
  status: "pending" | "approved" | "rejected";
  submitted_by: string | null;
};

export const EVENT_KIND_LABELS: Record<string, string> = {
  competition: "Competition",
  hackathon: "Hackathon",
  workshop: "Workshop",
  talk: "Talk",
  job_fair: "Job fair",
  internship: "Internship",
  society: "Society event",
  other: "Other",
};

export async function listEvents(): Promise<CampusEvent[]> {
  if (!isConfigured) return [];
  const supabase = await createClient();
  const since = new Date(Date.now() - 60 * 24 * 3_600_000).toISOString();
  const { data } = await supabase
    .from("events")
    .select("id, title, kind, starts_at, ends_at, campus, location, link, description, status, submitted_by")
    .gte("starts_at", since)
    .order("starts_at")
    .limit(300);
  return (data ?? []) as CampusEvent[];
}

export async function getEvent(id: string): Promise<CampusEvent | null> {
  if (!isConfigured || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select("id, title, kind, starts_at, ends_at, campus, location, link, description, status, submitted_by")
    .eq("id", id)
    .eq("status", "approved")
    .maybeSingle();
  return data as CampusEvent | null;
}

function stamp(d: Date) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function endOf(e: CampusEvent) {
  return e.ends_at ? new Date(e.ends_at) : new Date(new Date(e.starts_at).getTime() + 2 * 3_600_000);
}

export function googleCalendarUrl(e: CampusEvent) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${stamp(new Date(e.starts_at))}/${stamp(endOf(e))}`,
    details: [e.description, e.link].filter(Boolean).join("\n\n"),
    location: [e.location, e.campus ? `FAST ${e.campus}` : null].filter(Boolean).join(", "),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escape(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

export function toIcs(e: CampusEvent) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Sabaq//Events//EN",
    "BEGIN:VEVENT",
    `UID:${e.id}@sabaq`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(new Date(e.starts_at))}`,
    `DTEND:${stamp(endOf(e))}`,
    `SUMMARY:${escape(e.title)}`,
    e.location || e.campus ? `LOCATION:${escape([e.location, e.campus ? `FAST ${e.campus}` : null].filter(Boolean).join(", "))}` : "",
    e.description || e.link ? `DESCRIPTION:${escape([e.description, e.link].filter(Boolean).join("\n\n"))}` : "",
    e.link ? `URL:${e.link}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);
  return lines.join("\r\n");
}
