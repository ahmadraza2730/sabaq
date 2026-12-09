import type { Metadata } from "next";
import { one } from "@/components/ErrorNote";
import { Flashcards } from "@/components/Flashcards";
import { listPaperCourses, listPastPapers } from "@/lib/pastPapers";
import { getSession } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Flashcards and quizzes",
  description: "Flashcards and quick quizzes made from FAST course notes and past papers, with spaced repetition.",
};

export default async function FlashcardsPage({ searchParams }: PageProps<"/flashcards">) {
  const query = await searchParams;
  const [session, courses, papers] = await Promise.all([getSession(), listPaperCourses(), listPastPapers()]);
  const pdfs = new Map<string, number>();
  for (const p of papers) {
    if (p.ext === "pdf" && !p.lab && p.kind !== "Course outline") pdfs.set(p.slug, (pdfs.get(p.slug) ?? 0) + 1);
  }
  const usable = courses
    .filter((c) => (pdfs.get(c.slug) ?? 0) >= 2)
    .map((c) => ({ slug: c.slug, name: c.name, code: c.code }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="pt-10">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
        Flash<span className="ink-gradient">cards</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">
        Cards and a quick quiz made from a course&apos;s notes and past papers. The ones you miss come back until they stick.
      </p>
      <div className="mt-8">
        <Flashcards courses={usable} signedIn={Boolean(session)} initialSlug={one(query.course)} />
      </div>
    </div>
  );
}
