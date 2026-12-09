import Link from "next/link";
import { PAPER_SOURCES, type PastPaper } from "@/lib/pastPapers";

/** Names the archives a set of papers came from, linked to GitHub. */
export function ArchiveCredit({ papers }: { papers?: PastPaper[] }) {
  const used = papers
    ? PAPER_SOURCES.filter((s) => papers.some((p) => p.source.repo === s.repo))
    : PAPER_SOURCES;
  const owners = [...new Map(used.map((s) => [s.repo.split("/")[0], s])).values()];
  return (
    <p className="max-w-2xl text-sm text-ink-soft">
      Linked from {owners.length === 1 ? "a" : owners.length} student-run{" "}
      {owners.length === 1 ? "archive" : "archives"} on GitHub
      {owners.length <= 4 && (
        <>
          {": "}
          {owners.map((s, i) => (
            <span key={s.repo}>
              {i > 0 && ", "}
              <a href={`https://github.com/${s.repo.split("/")[0]}`} target="_blank" rel="noopener noreferrer" className="ink-link font-semibold text-ink">
                {s.repo.split("/")[0]}
              </a>
            </span>
          ))}
        </>
      )}
      . Files open on GitHub.{" "}
      <Link href="/past-papers#sources" className="ink-link font-semibold text-ink">
        All sources
      </Link>
    </p>
  );
}
