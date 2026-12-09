import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { supabaseKey, supabaseUrl } from "@/lib/config";
import { isPushEnabled, sendPush } from "@/lib/push";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Row = {
  endpoint: string;
  p256dh: string;
  auth: string;
  due_count: number;
  first_due: string | null;
  exam_count: number;
  first_exam: string | null;
};

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** Runs each morning (see vercel.json): one note per phone that has something due or an exam close. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  }
  if (!isPushEnabled()) return NextResponse.json({ skipped: "push not configured" });

  const supabase = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("push_digest", { p_secret: secret });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let sent = 0;
  let removed = 0;
  for (const row of (data ?? []) as Row[]) {
    if (!row.due_count && !row.exam_count) continue;
    const parts: string[] = [];
    if (row.exam_count) parts.push(row.exam_count === 1 ? `${row.first_exam} is in the next two days` : `${plural(row.exam_count, "paper")} in the next two days`);
    if (row.due_count) parts.push(row.due_count === 1 ? `"${row.first_due}" is due today` : `${plural(row.due_count, "task")} due today`);
    const result = await sendPush(row, {
      title: row.exam_count ? "Exam coming up" : "Due today",
      body: parts.join(". ") + ".",
      url: row.exam_count ? "/exams" : "/tasks",
      tag: "sabaq-daily",
    });
    if (result === "sent") sent++;
    if (result === "gone") {
      await supabase.rpc("push_forget", { p_secret: secret, p_endpoint: row.endpoint });
      removed++;
    }
  }
  return NextResponse.json({ sent, removed });
}
