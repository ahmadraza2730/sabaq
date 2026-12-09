import { redirect } from "next/navigation";

/** The LeetCode list now lives on the Practice page. */
export default async function LeetCodeRedirect(props: PageProps<"/practice/leetcode">) {
  const query = await props.searchParams;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (typeof v === "string" && v) params.set(k, v);
  const s = params.toString();
  redirect(s ? `/practice?${s}#leetcode` : "/practice#leetcode");
}
