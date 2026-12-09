import { extractText, getDocumentProxy } from "unpdf";
import type { PastPaper } from "@/lib/pastPapers";

export function rawPaperUrl(p: PastPaper) {
  const path = p.path.split("/").map(encodeURIComponent).join("/");
  return `https://raw.githubusercontent.com/${p.source.repo}/${p.source.branch}/${path}`;
}

/** The plain text of a past paper PDF, or "" if it cannot be read. */
export async function paperText(p: PastPaper) {
  const res = await fetch(rawPaperUrl(p), { signal: AbortSignal.timeout(12000) });
  if (!res.ok) return "";
  const buffer = await res.arrayBuffer();
  if (buffer.byteLength > 12 * 1024 * 1024) return "";
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  return text.replace(/\s+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim();
}

/** The first JSON object in a model's reply. */
export function parseJson(raw: string) {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("no json");
  return JSON.parse(raw.slice(start, end + 1));
}

/** How many times this user did `kind` in the last day (code_runs doubles as a usage log). */
export async function usedToday(
  supabase: Awaited<ReturnType<typeof import("@/lib/supabase/server").createClient>>,
  userId: string,
  kind: string,
) {
  const since = new Date(Date.now() - 24 * 3_600_000).toISOString();
  const { count } = await supabase
    .from("code_runs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("kind", kind)
    .gte("created_at", since);
  return count ?? 0;
}
