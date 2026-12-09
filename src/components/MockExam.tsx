"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { MockPaper } from "@/app/api/mock/route";

type Course = { slug: string; name: string; code: string | null; count: number };

function clock(seconds: number) {
  const s = Math.max(0, seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function Block({ text }: { text: string }) {
  return <div className="whitespace-pre-wrap break-words font-[inherit] leading-relaxed">{text}</div>;
}

export function MockExam({ courses, signedIn, initialSlug }: { courses: Course[]; signedIn: boolean; initialSlug?: string }) {
  const [slug, setSlug] = useState(initialSlug && courses.some((c) => c.slug === initialSlug) ? initialSlug : courses[0]?.slug ?? "");
  const [kind, setKind] = useState("Final");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [paper, setPaper] = useState<MockPaper | null>(null);
  const [left, setLeft] = useState(0);
  const [running, setRunning] = useState(false);
  const [shown, setShown] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setLeft((s) => (s <= 1 ? 0 : s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (running && left === 0) setRunning(false);
  }, [left, running]);

  const course = useMemo(() => courses.find((c) => c.slug === slug), [courses, slug]);

  async function make() {
    setLoading(true);
    setError("");
    setPaper(null);
    setShown({});
    try {
      const res = await fetch("/api/mock", { method: "POST", body: JSON.stringify({ slug, kind }) });
      const data = (await res.json()) as { paper?: MockPaper; error?: string };
      if (!res.ok || !data.paper) throw new Error(data.error ?? "Something went wrong.");
      setPaper(data.paper);
      setLeft(data.paper.minutes * 60);
      setRunning(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const finished = paper && !running && left === 0;

  return (
    <div className="grid gap-6">
      <div className="sheet sheet-tight grid gap-3 p-5 pl-7 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Course</span>
          <select value={slug} onChange={(e) => setSlug(e.target.value)} className="field py-2">
            {courses.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
                {c.code ? ` (${c.code})` : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Exam</span>
          <select value={kind} onChange={(e) => setKind(e.target.value)} className="field py-2">
            <option>Sessional I</option>
            <option>Sessional II</option>
            <option>Final</option>
          </select>
        </label>
        {signedIn ? (
          <button type="button" onClick={make} disabled={loading || !slug} className="btn py-2.5">
            {loading ? "Writing your paper…" : "Make a mock"}
          </button>
        ) : (
          <Link href="/login?next=/mock" className="btn py-2.5">
            Sign in to start
          </Link>
        )}
        {course && (
          <p className="text-xs text-ink-soft sm:col-span-3">
            Built from {Math.min(3, course.count)} real {course.name} papers in the archive. Takes about 20 to 40 seconds.
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded border border-margin bg-sheet p-3 text-sm">
          {error}
        </p>
      )}

      {loading && (
        <div className="sheet sheet-tight p-6 pl-8 text-ink-soft">
          Reading past papers and writing a fresh one in the same style…
        </div>
      )}

      {paper && (
        <article className="sheet p-6 pl-8 sm:pl-32">
          <div className="sticky top-14 z-10 -mx-6 -mt-6 mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-rule bg-sheet/95 px-6 py-3 backdrop-blur sm:-ml-32 sm:pl-32">
            <span className={`stat-number text-3xl tabular-nums ${left < 300 && running ? "text-margin" : ""}`}>{clock(left)}</span>
            <span className="flex flex-wrap gap-2">
              {!running && left > 0 && (
                <button type="button" onClick={() => setRunning(true)} className="btn h-9 px-4 py-0 text-sm">
                  {left === paper.minutes * 60 ? "Start the timer" : "Resume"}
                </button>
              )}
              {running && (
                <button type="button" onClick={() => setRunning(false)} className="btn btn-quiet h-9 px-4 py-0 text-sm">
                  Pause
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setLeft(0);
                  setShown(Object.fromEntries(paper.questions.map((q) => [q.n, true])));
                }}
                className="btn btn-quiet h-9 px-4 py-0 text-sm"
              >
                Finish and show answers
              </button>
              <button type="button" onClick={() => window.print()} className="btn btn-quiet h-9 px-4 py-0 text-sm">
                Print
              </button>
            </span>
          </div>

          <h2 className="font-display text-2xl font-bold">{paper.title}</h2>
          <p className="mt-1 text-sm text-ink-soft">
            {paper.minutes} minutes · {paper.totalMarks} marks · Mock paper written by Sabaq&apos;s assistant from real FAST
            papers. Check answers against your notes.
          </p>
          {paper.instructions && <p className="mt-3 text-sm">{paper.instructions}</p>}

          <ol className="mt-6 grid gap-6">
            {paper.questions.map((q) => (
              <li key={q.n} className="border-t border-rule pt-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-lg font-bold">Question {q.n}</h3>
                  {q.marks > 0 && <span className="text-sm font-semibold text-ink-soft">[{q.marks} marks]</span>}
                </div>
                <div className="mt-2">
                  <Block text={q.text} />
                </div>
                <div className="mt-3">
                  {shown[q.n] ? (
                    <div className="rounded-lg border border-ok/40 bg-[color-mix(in_srgb,var(--color-ok)_8%,transparent)] p-3 text-sm">
                      <p className="mb-1 font-semibold text-ok">Model answer</p>
                      <Block text={q.answer} />
                      <Link
                        href={`/assistant?q=${encodeURIComponent(`Explain this ${course?.name ?? ""} exam question step by step:\n\n${q.text}`.slice(0, 1500))}`}
                        className="ink-link mt-2 inline-block font-semibold"
                      >
                        Ask the assistant to explain
                      </Link>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShown({ ...shown, [q.n]: true })}
                      className="text-sm font-semibold text-ultra hover:underline"
                    >
                      {finished ? "Show the answer" : "Peek at the answer"}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-8 border-t border-rule pt-4 text-sm text-ink-soft">
            <p className="font-semibold text-ink">Real papers it was based on</p>
            <ul className="mt-1 grid gap-1">
              {paper.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="ink-link">
                    {s.name}
                  </a>
                  {s.term && <> · {s.term}</>}
                </li>
              ))}
            </ul>
          </div>
        </article>
      )}
    </div>
  );
}
