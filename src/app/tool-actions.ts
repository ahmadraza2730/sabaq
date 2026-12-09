"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, getSession } from "@/lib/supabase/server";

function text(formData: FormData, key: string, max = 200) {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

async function requireSession(next: string) {
  const session = await getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(next)}`);
  return session;
}

function back(path: string, params: Record<string, string>): never {
  redirect(`${path}?${new URLSearchParams(params).toString()}`);
}

// ---------- Timetable and attendance ----------

export async function addTimetableEntry(formData: FormData) {
  await requireSession("/timetable");
  const course = text(formData, "course", 80);
  const courseId = text(formData, "course_id", 40);
  const day = Number(formData.get("day"));
  const starts = text(formData, "starts_at", 5);
  const ends = text(formData, "ends_at", 5);
  const room = text(formData, "room", 40);
  const kind = formData.get("kind") === "lab" ? "lab" : "lecture";
  const time = /^\d{2}:\d{2}$/;
  if (!course) back("/timetable", { error: "Write the course name." });
  if (!(day >= 1 && day <= 7)) back("/timetable", { error: "Pick a day." });
  if (!time.test(starts) || !time.test(ends) || ends <= starts) {
    back("/timetable", { error: "The class must end after it starts." });
  }
  const supabase = await createClient();
  const { error } = await supabase.from("timetable_entries").insert({
    course_label: course,
    course_id: /^[0-9a-f-]{36}$/i.test(courseId) ? courseId : null,
    day,
    starts_at: starts,
    ends_at: ends,
    room: room || null,
    kind,
  });
  if (error) back("/timetable", { error: `Could not add the class: ${error.message}` });
  revalidatePath("/timetable");
  back("/timetable", { notice: `Added ${course}.` });
}

export async function deleteTimetableEntry(id: string) {
  await requireSession("/timetable");
  const supabase = await createClient();
  await supabase.from("timetable_entries").delete().eq("id", id);
  revalidatePath("/timetable");
}

export async function markAttendance(entryId: string, onDate: string, present: boolean | null) {
  await requireSession("/timetable");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(onDate)) return;
  const supabase = await createClient();
  if (present === null) {
    await supabase.from("attendance_marks").delete().eq("entry_id", entryId).eq("on_date", onDate);
  } else {
    await supabase
      .from("attendance_marks")
      .upsert({ entry_id: entryId, on_date: onDate, present }, { onConflict: "entry_id,on_date" });
  }
  revalidatePath("/timetable");
}

export async function markAttendanceForm(formData: FormData) {
  const entry = text(formData, "entry_id", 40);
  const date = text(formData, "on_date", 10);
  const present = formData.get("present") === "yes";
  if (!entry || !date) back("/timetable", { error: "Pick the class and the date." });
  await markAttendance(entry, date, present);
  back("/timetable", { notice: present ? "Marked present." : "Marked absent." });
}

// ---------- Course tips ----------

export async function addCourseTip(courseId: string, path: string, formData: FormData) {
  await requireSession(path);
  const body = text(formData, "body", 1500);
  const workload = Number(formData.get("workload"));
  const difficulty = Number(formData.get("difficulty"));
  const taken = text(formData, "taken", 30);
  if (body.length < 30) back(path, { error: "Write at least a couple of sentences (30 characters)." });
  if (!(workload >= 1 && workload <= 5 && difficulty >= 1 && difficulty <= 5)) {
    back(path, { error: "Rate the workload and difficulty from 1 to 5." });
  }
  const supabase = await createClient();
  const { error } = await supabase.from("course_tips").insert({
    course_id: courseId,
    body,
    workload,
    difficulty,
    taken: taken || null,
  });
  if (error) back(path, { error: `Could not save your tip: ${error.message}` });
  revalidatePath(path);
  back(path, { notice: "Thanks! A reviewer will check your tip, then it shows here." });
}

export async function deleteCourseTip(id: string, path: string) {
  await requireSession(path);
  const supabase = await createClient();
  await supabase.from("course_tips").delete().eq("id", id);
  revalidatePath(path);
}

export async function reviewCourseTip(id: string, decision: "approved" | "rejected") {
  const session = await getSession();
  if (!session || session.profile.role !== "admin") redirect("/");
  const supabase = await createClient();
  const { data } = await supabase
    .from("course_tips")
    .update({ status: decision })
    .eq("id", id)
    .select("author_id, course_id, courses(code)")
    .maybeSingle();
  if (data) {
    const code = (data.courses as unknown as { code: string } | null)?.code ?? "";
    await supabase.rpc("notify_user", {
      target: data.author_id,
      n_key: `tip:${id}`,
      n_kind: "review",
      n_title: decision === "approved" ? `Your ${code} tip is live` : `Your ${code} tip was not published`,
      n_body: decision === "approved" ? "Thanks for helping the next batch." : "It may have named a teacher or broken the guidelines.",
      n_link: code ? `/u/fast-nuces/${code}/tips` : null,
    });
  }
  revalidatePath("/admin");
  revalidatePath("/", "layout");
}

// ---------- Events ----------

const EVENT_KINDS = ["competition", "hackathon", "workshop", "talk", "job_fair", "internship", "society", "other"];
const EVENT_CAMPUSES = ["Islamabad", "Lahore", "Karachi", "Peshawar", "Chiniot-Faisalabad", "Multan", "Online", "Other"];

export async function submitEvent(formData: FormData) {
  await requireSession("/events");
  const title = text(formData, "title", 120);
  const kind = text(formData, "kind", 20);
  const campus = text(formData, "campus", 30);
  const date = text(formData, "date", 10);
  const time = text(formData, "time", 5) || "09:00";
  const endDate = text(formData, "end_date", 10);
  const location = text(formData, "location", 120);
  const link = text(formData, "link", 300);
  const description = text(formData, "description", 1000);
  if (title.length < 4) back("/events", { error: "Give the event a title." });
  if (!EVENT_KINDS.includes(kind)) back("/events", { error: "Pick what kind of event it is." });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) back("/events", { error: "Add the date and time." });
  if (link && !/^https?:\/\//.test(link)) back("/events", { error: "The link should start with https://" });
  // Times are entered in Pakistan time.
  const starts = new Date(`${date}T${time}:00+05:00`);
  const ends = /^\d{4}-\d{2}-\d{2}$/.test(endDate) ? new Date(`${endDate}T23:59:00+05:00`) : null;
  if (ends && ends < starts) back("/events", { error: "The end date is before the start." });
  const supabase = await createClient();
  const { error } = await supabase.from("events").insert({
    title,
    kind,
    campus: EVENT_CAMPUSES.includes(campus) ? campus : null,
    starts_at: starts.toISOString(),
    ends_at: ends?.toISOString() ?? null,
    location: location || null,
    link: link || null,
    description: description || null,
  });
  if (error) back("/events", { error: `Could not submit: ${error.message}` });
  revalidatePath("/events");
  back("/events", { notice: "Thanks! It shows on the calendar once a reviewer approves it." });
}

export async function reviewEvent(id: string, decision: "approved" | "rejected") {
  const session = await getSession();
  if (!session || session.profile.role !== "admin") redirect("/");
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .update({ status: decision })
    .eq("id", id)
    .select("submitted_by, title")
    .maybeSingle();
  if (data?.submitted_by) {
    await supabase.rpc("notify_user", {
      target: data.submitted_by,
      n_key: `event-review:${id}`,
      n_kind: "review",
      n_title: decision === "approved" ? `"${data.title}" is on the calendar` : `"${data.title}" was not published`,
      n_body: null,
      n_link: "/events",
    });
  }
  revalidatePath("/admin");
  revalidatePath("/events");
}

export async function deleteEvent(id: string) {
  await requireSession("/events");
  const supabase = await createClient();
  await supabase.from("events").delete().eq("id", id);
  revalidatePath("/events");
}

// ---------- Leaderboard ----------

export async function setLeaderboardVisibility(show: boolean) {
  const session = await requireSession("/practice/leaderboard");
  const supabase = await createClient();
  await supabase.from("profiles").update({ show_on_leaderboard: show }).eq("id", session.userId);
  revalidatePath("/practice/leaderboard");
}
