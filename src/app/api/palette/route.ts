import { NextResponse } from "next/server";
import { listCourses } from "@/lib/data";
import { listPaperCourses } from "@/lib/pastPapers";
import { CAMPUS_INFO, listFaculty } from "@/lib/faculty";
import { listProblems } from "@/lib/practice";

// Everything the Ctrl+K search can jump to. Public data only, cached for an hour.
export const revalidate = 3600;

export async function GET() {
  const [courses, paperCourses] = await Promise.all([listCourses(), listPaperCourses()]);
  return NextResponse.json({
    courses: courses.map((c) => ({ code: c.code, title: c.title, uni: c.university_slug })),
    papers: paperCourses.map((c) => ({ folder: c.name, slug: c.slug, code: c.code, semester: c.semester, count: c.count })),
    faculty: listFaculty().map((f) => ({ n: f.n, r: f.k, c: f.c, campus: CAMPUS_INFO[f.c].name })),
    problems: listProblems().map((p) => ({ slug: p.slug, title: p.title, track: p.track, difficulty: p.difficulty })),
  });
}
