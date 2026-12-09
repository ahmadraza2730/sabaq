import { NextResponse } from "next/server";
import { isPushEnabled, sendPush } from "@/lib/push";
import { createClient, getSession } from "@/lib/supabase/server";

/** Sends a test reminder to every phone the student has turned reminders on for. */
export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!isPushEnabled()) return NextResponse.json({ error: "Phone reminders are not switched on yet." }, { status: 503 });
  const supabase = await createClient();
  const { data } = await supabase.from("push_subscriptions").select("endpoint, p256dh, auth").limit(10);
  let sent = 0;
  for (const row of data ?? []) {
    const result = await sendPush(row, {
      title: "Sabaq reminders are on",
      body: "You will get a note each morning when work is due or a paper is close.",
      url: "/tasks",
      tag: "sabaq-test",
    });
    if (result === "sent") sent++;
    if (result === "gone") await supabase.from("push_subscriptions").delete().eq("endpoint", row.endpoint);
  }
  return NextResponse.json({ sent });
}
