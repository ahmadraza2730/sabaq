import type { Metadata } from "next";
import { one } from "@/components/ErrorNote";
import { MockExam } from "@/components/MockExam";
import { listPaperCourses, listPastPapers } from "@/lib/pastPapers";
import { getSession } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Mock exams from FAST past papers",
  description: "Timed mock sessionals and finals written in the style of real FAST-NUCES papers, with model answers.",
};

export default async function MockPage({ searchParams }: PageProps<"/mock">) {
  const query = await searchParams;
  const [session, courses, papers] = await Promise.all([getSession(), listPaperCourses(), listPastPapers()]);
  // Courses with at least three readable PDF papers.
  const pdfs = new Map<string, number>();
  for (const p of papers) {
    if (p.ext === "pdf" && !p.lab && p.kind !== "Course outline" && p.kind !== "Quiz") {
      pdfs.set(p.slug, (pdfs.get(p.slug) ?? 0) + 1);
    }
  }
  const usable = courses
    .filter((c) => (pdfs.get(c.slug) ?? 0) >= 3)
    .map((c) => ({ slug: c.slug, name: c.name, code: c.code, count: pdfs.get(c.slug) ?? 0 }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="pt-10">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
        Mock <span className="ink-gradient">exams</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">
        A fresh, timed paper in the style of real FAST papers, with model answers.
      </p>
      <div className="mt-8">
        <MockExam courses={usable} signedIn={Boolean(session)} initialSlug={one(query.course)} />
      </div>
    </div>
  );
}
