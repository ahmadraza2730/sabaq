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

// ---------- Exams ----------

const EXAM_KINDS = ["Sessional I", "Sessional II", "Mid", "Final", "Quiz", "Lab", "Other"];

export async function addExam(formData: FormData) {
  await requireSession("/exams");
  const picked = text(formData, "course_slug", 120);
  const [slug, ...nameParts] = picked.split("|");
  const typed = text(formData, "course", 120);
  const course = typed || nameParts.join("|");
  const kind = EXAM_KINDS.includes(text(formData, "kind", 20)) ? text(formData, "kind", 20) : "Final";
  const date = text(formData, "date", 10);
  const time = text(formData, "time", 5) || "09:00";
  const room = text(formData, "room", 60);
  if (!course) back("/exams", { error: "Pick the course or write its name." });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) back("/exams", { error: "Pick the date and time." });
  const startsAt = new Date(`${date}T${time}:00+05:00`);
  if (Number.isNaN(startsAt.getTime())) back("/exams", { error: "That date does not look right." });
  const supabase = await createClient();
  const { error } = await supabase.from("exams").insert({
    course,
    course_slug: !typed && slug ? slug : null,
    kind,
    starts_at: startsAt.toISOString(),
    room: room || null,
  });
  if (error) back("/exams", { error: `Could not add the paper: ${error.message}` });
  revalidatePath("/exams");
  back("/exams", { notice: `Added ${course} ${kind}.` });
}

export async function deleteExam(id: string) {
  await requireSession("/exams");
  const supabase = await createClient();
  await supabase.from("exams").delete().eq("id", id);
  revalidatePath("/exams");
}

// ---------- Book exchange ----------

const CAMPUSES = ["Islamabad", "Lahore", "Karachi", "Peshawar", "Chiniot-Faisalabad", "Multan"];

export async function addBook(formData: FormData) {
  await requireSession("/books");
  const title = text(formData, "title", 140);
  const campus = text(formData, "campus", 40);
  const offer = ["sell", "free", "swap"].includes(text(formData, "offer", 10)) ? text(formData, "offer", 10) : "sell";
  const condition = ["new", "good", "used", "notes"].includes(text(formData, "condition", 10)) ? text(formData, "condition", 10) : "good";
  const price = Number(text(formData, "price", 7));
  const contact = text(formData, "contact", 120);
  const course = text(formData, "course", 120);
  const details = text(formData, "details", 500);
  if (title.length < 2) back("/books", { error: "Write the book or item name." });
  if (!CAMPUSES.includes(campus)) back("/books", { error: "Pick your campus." });
  if (contact.length < 3) back("/books", { error: "Add how buyers can reach you, such as a WhatsApp number or email." });
  if (offer === "sell" && !(price > 0 && price <= 100000)) back("/books", { error: "Add a price in rupees." });
  const supabase = await createClient();
  const { error } = await supabase.from("book_listings").insert({
    title,
    campus,
    offer,
    condition,
    price: offer === "sell" ? Math.round(price) : null,
    contact,
    course: course || null,
    details: details || null,
  });
  if (error) back("/books", { error: `Could not list it: ${error.message}` });
  revalidatePath("/books");
  back("/books", { notice: `Listed ${title}.`, campus });
}

export async function closeBook(id: string) {
  await requireSession("/books");
  const supabase = await createClient();
  await supabase.from("book_listings").update({ is_open: false }).eq("id", id);
  revalidatePath("/books");
}

export async function deleteBook(id: string) {
  await requireSession("/books");
  const supabase = await createClient();
  await supabase.from("book_listings").delete().eq("id", id);
  revalidatePath("/books");
}
