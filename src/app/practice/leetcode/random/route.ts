import { NextResponse } from "next/server";
import { filterLeetCode, leetCodeUrl } from "@/lib/leetcode";

export const dynamic = "force-dynamic";

/** Sends you to a random free problem that matches the current filters. */
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const pool = filterLeetCode({
    q: params.get("q") ?? "",
    level: params.get("level") ?? "",
    topic: params.get("topic") ?? "",
    course: params.get("course") ?? "",
    free: true,
  });
  if (!pool.length) return NextResponse.redirect(new URL("/practice/leetcode", request.url));
  const pick = pool[Math.floor(Math.random() * pool.length)];
  return NextResponse.redirect(leetCodeUrl(pick.slug));
}
