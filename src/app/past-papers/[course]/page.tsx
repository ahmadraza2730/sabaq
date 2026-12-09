import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArchiveCredit } from "@/components/PaperCredit";
import { PastPaperList } from "@/components/PastPaperList";
import { listPaperCourses, pastPapersBySlug } from "@/lib/pastPapers";

type Props = PageProps<"/past-papers/[course]">;

export async function generateStaticParams() {
  return (await listPaperCourses()).map((c) => ({ course: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { course } = await params;
  const c = (await listPaperCourses()).find((x) => x.slug === course);
  if (!c) return { title: "Past papers" };
  return {
    title: `${c.name} past papers`,
    description: `${c.count} FAST ${c.name} sessionals, mids, finals and quizzes${c.solved ? `, ${c.solved} with solutions` : ""}.`,
  };
}

export default async function CoursePapersPage({ params }: Props) {
  const { course } = await params;
  const [papers, courses] = await Promise.all([pastPapersBySlug(course), listPaperCourses()]);
  const info = courses.find((c) => c.slug === course);
  if (!info || papers.length === 0) notFound();

  return (
    <div className="pt-10">
      <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
        <Link href="/past-papers" className="ink-link">Past papers</Link>
        {info.semester && (
          <>
            {" / "}
            <Link href={`/past-papers#sem-${info.semester}`} className="ink-link">Semester {info.semester}</Link>
          </>
        )}
      </nav>
      <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
        {info.name} <span className="ink-gradient">past papers</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">
        {info.count} {info.count === 1 ? "paper" : "papers"}
        {info.solved > 0 && <>, {info.solved} with solutions</>}
        {info.campuses.length > 0 && <>, from {info.campuses.join(", ")}</>}.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        <ArchiveCredit papers={papers} />
        {info.code && (
          <Link href={`/u/fast-nuces/${info.code}`} className="btn btn-quiet h-9 px-3 py-0 text-sm">
            {info.code} course page
          </Link>
        )}
      </div>
      <div className="mt-8">
        <PastPaperList papers={papers} />
      </div>
    </div>
  );
}
