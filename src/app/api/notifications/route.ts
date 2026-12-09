import { NextResponse } from "next/server";
import { isConfigured } from "@/lib/config";
import { listNotifications, refreshNotifications } from "@/lib/notifications";
import { createClient, getSession } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isConfigured) return NextResponse.json({ items: [], unread: 0 });
  const session = await getSession();
  if (!session) return NextResponse.json({ items: [], unread: 0 }, { status: 401 });
  try {
    await refreshNotifications(session.userId);
  } catch (error) {
    console.error("Could not refresh notifications", error);
  }
  return NextResponse.json(await listNotifications(session.userId));
}

/** { ids?: number[] } marks those read; no ids marks everything read. { clear: true } deletes read ones. */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { ids?: unknown; clear?: unknown };
  const supabase = await createClient();
  if (body.clear === true) {
    await supabase.from("notifications").delete().eq("user_id", session.userId).eq("read", true);
  } else {
    let query = supabase.from("notifications").update({ read: true }).eq("user_id", session.userId).eq("read", false);
    if (Array.isArray(body.ids)) {
      const ids = body.ids.filter((x): x is number => Number.isInteger(x)).slice(0, 100);
      if (!ids.length) return NextResponse.json({ ok: true });
      query = query.in("id", ids);
    }
    await query;
  }
  return NextResponse.json({ ok: true });
}
