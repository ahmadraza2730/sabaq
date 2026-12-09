"use client";

import { useMemo, useState } from "react";
import type { PastPaper, PastPaperKind } from "@/lib/pastPapers";
import { SaveOfflineButton } from "@/components/OfflinePapers";

const KINDS: PastPaperKind[] = ["Final", "Mid", "Sessional II", "Sessional I", "Quiz", "Assignment", "Other", "Course outline"];

function heading(kind: PastPaperKind) {
  if (kind === "Other") return "Other papers";
  if (kind === "Course outline") return "Course outlines";
  if (kind === "Quiz") return "Quizzes";
  return `${kind} papers`;
}

function Badge({ children, tone = "soft" }: { children: React.ReactNode; tone?: "soft" | "ok" | "red" }) {
  const cls =
    tone === "ok"
      ? "border-ok/40 text-ok"
      : tone === "red"
        ? "border-margin/40 text-margin"
        : "border-rule text-ink-soft";
  return <span className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold ${cls}`}>{children}</span>;
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded border px-2.5 py-1 text-sm font-semibold ${
        on ? "border-transparent bg-ink text-sheet" : "border-rule bg-sheet hover:border-ultra"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Past papers grouped by exam, newest first, with filters for exam, campus,
 * theory or lab, and solved papers only.
 */
export function PastPaperList({ papers, showFolder = false }: { papers: PastPaper[]; showFolder?: boolean }) {
  const [kind, setKind] = useState<PastPaperKind | "all">("all");
  const [campus, setCampus] = useState<string>("all");
  const [part, setPart] = useState<"all" | "theory" | "lab">("all");
  const [solvedOnly, setSolvedOnly] = useState(false);
  const [text, setText] = useState("");

  const kinds = KINDS.filter((k) => papers.some((p) => p.kind === k));
  const campuses = [...new Set(papers.map((p) => p.campus ?? "Campus not stated"))].sort();
  const hasLab = papers.some((p) => p.lab) && papers.some((p) => !p.lab);
  const hasSolved = papers.some((p) => p.solution);

  const shown = useMemo(() => {
    const needle = text.trim().toLowerCase();
    return papers.filter(
      (p) =>
        (kind === "all" || p.kind === kind) &&
        (campus === "all" || (p.campus ?? "Campus not stated") === campus) &&
        (part === "all" || (part === "lab" ? p.lab : !p.lab)) &&
        (!solvedOnly || p.solution) &&
        (!needle || `${p.name} ${p.term ?? ""} ${p.folder}`.toLowerCase().includes(needle)),
    );
  }, [papers, kind, campus, part, solvedOnly, text]);

  const groups = KINDS.map((k) => ({ kind: k, items: shown.filter((p) => p.kind === k) })).filter(
    (g) => g.items.length > 0,
  );

  const showFilters = papers.length > 6;

  return (
    <div className="grid gap-6">
      {showFilters && (
        <div className="sheet sheet-tight grid gap-3 p-4 pl-6 text-sm">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 w-16 text-ink-soft">Exam</span>
            <Chip on={kind === "all"} onClick={() => setKind("all")}>All</Chip>
            {kinds.map((k) => (
              <Chip key={k} on={kind === k} onClick={() => setKind(k)}>
                {k === "Course outline" ? "Outlines" : k === "Quiz" ? "Quizzes" : k}
              </Chip>
            ))}
          </div>
          {campuses.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 w-16 text-ink-soft">Campus</span>
              <Chip on={campus === "all"} onClick={() => setCampus("all")}>All</Chip>
              {campuses.map((c) => (
                <Chip key={c} on={campus === c} onClick={() => setCampus(c)}>
                  {c}
                </Chip>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            {hasLab && (
              <>
                <span className="mr-1 w-16 text-ink-soft">Part</span>
                <Chip on={part === "all"} onClick={() => setPart("all")}>Both</Chip>
                <Chip on={part === "theory"} onClick={() => setPart("theory")}>Theory</Chip>
                <Chip on={part === "lab"} onClick={() => setPart("lab")}>Lab</Chip>
              </>
            )}
            {hasSolved && (
              <label className="ml-auto flex cursor-pointer items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={solvedOnly}
                  onChange={(e) => setSolvedOnly(e.target.checked)}
                  className="size-4 accent-[var(--color-ultra)]"
                />
                With solutions only
              </label>
            )}
          </div>
          <label className="sr-only" htmlFor="paper-filter">Filter by name or year</label>
          <input
            id="paper-filter"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Filter by year or name, such as 2024 or Spring"
            className="field py-2"
          />
          <p className="text-ink-soft" aria-live="polite">
            Showing {shown.length} of {papers.length}
          </p>
        </div>
      )}

      {groups.length === 0 && <p className="text-ink-soft">No papers match these filters.</p>}

      {groups.map(({ kind: k, items }) => (
        <section key={k}>
          <h3 className="mb-2 flex items-baseline gap-2 font-display text-lg font-bold">
            {heading(k)}
            <span className="text-sm font-normal tabular-nums text-ink-soft">{items.length}</span>
          </h3>
          <ul className="sheet">
            {items.map((p) => (
              <li key={p.id} className="line">
                <span className="in-margin text-xs font-semibold uppercase text-ink-soft">{p.ext}</span>
                <span className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-1">
                  <span className="min-w-0">
                    <a
                      href={p.viewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-words font-medium hover:text-ultra"
                    >
                      {p.name.replace(/_/g, " ")}
                    </a>
                    <span className="mt-1 flex flex-wrap gap-1.5">
                      {p.term && <Badge>{p.term}</Badge>}
                      {p.solution && <Badge tone="ok">With solution</Badge>}
                      {p.lab && <Badge tone="red">Lab</Badge>}
                      {p.campus && <Badge>{p.campus}</Badge>}
                      {showFolder && <Badge>{p.folder}</Badge>}
                    </span>
                  </span>
                  <span className="flex flex-wrap gap-2 text-sm">
                    <SaveOfflineButton
                      paper={{ url: p.rawUrl, name: p.name, course: p.folder, term: p.term, ext: p.ext }}
                    />
                    <a href={p.viewUrl} target="_blank" rel="noopener noreferrer" className="btn btn-quiet h-8 px-3 py-0">
                      View
                    </a>
                    <a href={p.downloadUrl} className="btn h-8 px-3 py-0" rel="noopener noreferrer">
                      Download
                    </a>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
