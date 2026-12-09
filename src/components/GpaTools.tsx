"use client";

import { useEffect, useMemo, useState } from "react";

import { GRADES } from "@/lib/grades";
const POINTS = Object.fromEntries(GRADES);

type Row = { id: string; name: string; credits: number; grade: string };
type Part = { id: string; label: string; weight: number; got: string; outOf: string };

const STORE = "sabaq:gpa";

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode: the numbers just are not remembered */
  }
}

function Num({ value, onChange, label, className = "" }: { value: string | number; onChange: (v: string) => void; label: string; className?: string }) {
  return (
    <input
      aria-label={label}
      inputMode="decimal"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/[^0-9.]/g, ""))}
      className={`field py-1.5 text-center tabular-nums ${className}`}
    />
  );
}

function Panel({ title, children, note }: { title: string; children: React.ReactNode; note?: string }) {
  return (
    <section className="sheet sheet-tight p-5 pl-7">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      {note && <p className="mt-1 text-sm text-ink-soft">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function GpaTools({ starter }: { starter: { name: string; credits: number }[] }) {
  const [ready, setReady] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [prevCgpa, setPrevCgpa] = useState("");
  const [prevCredits, setPrevCredits] = useState("");
  const [target, setTarget] = useState("3.0");
  const [remaining, setRemaining] = useState("");
  const [parts, setParts] = useState<Part[]>([]);
  const [aim, setAim] = useState("80");

  useEffect(() => {
    const saved = load<{
      rows?: Row[];
      prevCgpa?: string;
      prevCredits?: string;
      target?: string;
      remaining?: string;
      parts?: Part[];
      aim?: string;
    }>(STORE, {});
    setRows(
      saved.rows?.length
        ? saved.rows
        : (starter.length ? starter : [{ name: "Course 1", credits: 3 }]).map((c) => ({ id: uid(), ...c, grade: "B" })),
    );
    setPrevCgpa(saved.prevCgpa ?? "");
    setPrevCredits(saved.prevCredits ?? "");
    setTarget(saved.target ?? "3.0");
    setRemaining(saved.remaining ?? "");
    setAim(saved.aim ?? "80");
    setParts(
      saved.parts?.length
        ? saved.parts
        : [
            { id: uid(), label: "Sessional I", weight: 15, got: "", outOf: "" },
            { id: uid(), label: "Sessional II", weight: 15, got: "", outOf: "" },
            { id: uid(), label: "Assignments", weight: 10, got: "", outOf: "" },
            { id: uid(), label: "Quizzes", weight: 10, got: "", outOf: "" },
          ],
    );
    setReady(true);
  }, [starter]);

  useEffect(() => {
    if (ready) save(STORE, { rows, prevCgpa, prevCredits, target, remaining, parts, aim });
  }, [ready, rows, prevCgpa, prevCredits, target, remaining, parts, aim]);

  const sem = useMemo(() => {
    const credits = rows.reduce((s, r) => s + (Number(r.credits) || 0), 0);
    const points = rows.reduce((s, r) => s + (Number(r.credits) || 0) * (POINTS[r.grade] ?? 0), 0);
    return { credits, points, gpa: credits ? points / credits : 0 };
  }, [rows]);

  const pc = Number(prevCgpa);
  const pcr = Number(prevCredits);
  const hasPrev = prevCgpa !== "" && prevCredits !== "" && pc >= 0 && pc <= 4 && pcr > 0;
  const cgpa = hasPrev ? (pc * pcr + sem.points) / (pcr + sem.credits) : sem.gpa;
  const doneCredits = (hasPrev ? pcr : 0) + sem.credits;

  const t = Number(target);
  const rem = Number(remaining);
  const neededForTarget = rem > 0 && t > 0 ? (t * (doneCredits + rem) - cgpa * doneCredits) / rem : null;

  // What is needed in the final.
  const final = useMemo(() => {
    const used = parts.reduce((s, p) => s + (Number(p.weight) || 0), 0);
    const earned = parts.reduce((s, p) => {
      const g = Number(p.got);
      const o = Number(p.outOf);
      return o > 0 && g >= 0 && g <= o ? s + (g / o) * (Number(p.weight) || 0) : s;
    }, 0);
    const filled = parts.every((p) => Number(p.outOf) > 0 && p.got !== "");
    const finalWeight = Math.max(0, 100 - used);
    const need = finalWeight > 0 ? ((Number(aim) - earned) / finalWeight) * 100 : null;
    return { used, earned, filled, finalWeight, need };
  }, [parts, aim]);

  if (!ready) return <p className="text-ink-soft">Loading your numbers…</p>;

  return (
    <div className="grid gap-6">
      <Panel title="This semester's GPA" note="Pick the grade you got or expect in each course. Your numbers stay in this browser.">
        <div className="grid gap-2">
          <div className="hidden grid-cols-[1fr_5rem_6rem_2rem] gap-2 text-xs font-semibold text-ink-soft sm:grid">
            <span>Course</span>
            <span className="text-center">Credits</span>
            <span className="text-center">Grade</span>
            <span />
          </div>
          {rows.map((r, i) => (
            <div key={r.id} className="grid grid-cols-[1fr_4rem_5.5rem_2rem] items-center gap-2 sm:grid-cols-[1fr_5rem_6rem_2rem]">
              <input
                aria-label={`Course ${i + 1} name`}
                value={r.name}
                onChange={(e) => setRows(rows.map((x) => (x.id === r.id ? { ...x, name: e.target.value } : x)))}
                className="field py-1.5"
              />
              <Num
                label={`Course ${i + 1} credit hours`}
                value={r.credits}
                onChange={(v) => setRows(rows.map((x) => (x.id === r.id ? { ...x, credits: Number(v) || 0 } : x)))}
              />
              <select
                aria-label={`Course ${i + 1} grade`}
                value={r.grade}
                onChange={(e) => setRows(rows.map((x) => (x.id === r.id ? { ...x, grade: e.target.value } : x)))}
                className="field py-1.5"
              >
                {GRADES.map(([g, p]) => (
                  <option key={g} value={g}>
                    {g} ({p.toFixed(2)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setRows(rows.filter((x) => x.id !== r.id))}
                aria-label={`Remove ${r.name}`}
                className="text-lg text-ink-soft hover:text-margin"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setRows([...rows, { id: uid(), name: `Course ${rows.length + 1}`, credits: 3, grade: "B" }])} className="btn btn-quiet h-9 px-3 py-0 text-sm">
            Add a course
          </button>
          {starter.length > 0 && (
            <button type="button" onClick={() => setRows(starter.map((c) => ({ id: uid(), ...c, grade: "B" })))} className="btn btn-quiet h-9 px-3 py-0 text-sm">
              Reset to my semester&apos;s courses
            </button>
          )}
        </div>
        <div className="mt-5 flex flex-wrap items-end gap-x-10 gap-y-3">
          <p>
            <span className="block text-sm text-ink-soft">Semester GPA</span>
            <span className="stat-number ink-gradient text-5xl tabular-nums">{sem.gpa.toFixed(2)}</span>
          </p>
          <p className="text-sm text-ink-soft">
            {sem.credits} credit hours, {sem.points.toFixed(2)} grade points
          </p>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Your CGPA" note="Add your CGPA and credit hours before this semester, from Flex.">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <label className="grid gap-1">
              <span className="font-medium">CGPA so far</span>
              <Num label="CGPA so far" value={prevCgpa} onChange={setPrevCgpa} />
            </label>
            <label className="grid gap-1">
              <span className="font-medium">Credit hours so far</span>
              <Num label="Credit hours so far" value={prevCredits} onChange={setPrevCredits} />
            </label>
          </div>
          <p className="mt-5">
            <span className="block text-sm text-ink-soft">CGPA after this semester</span>
            <span className="stat-number ink-gradient text-5xl tabular-nums">{cgpa.toFixed(2)}</span>
          </p>
          {doneCredits > 0 && cgpa < 2 && (
            <p role="alert" className="mt-3 rounded border border-margin/50 p-2.5 text-sm text-margin">
              Below 2.00 means an academic warning at FAST. Three warnings in a row close the admission, so repeat
              low-grade courses early.
            </p>
          )}
        </Panel>

        <Panel title="Reach a target CGPA" note="How well you need to do from here on.">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <label className="grid gap-1">
              <span className="font-medium">Target CGPA</span>
              <Num label="Target CGPA" value={target} onChange={setTarget} />
            </label>
            <label className="grid gap-1">
              <span className="font-medium">Credit hours left</span>
              <Num label="Credit hours left" value={remaining} onChange={setRemaining} />
            </label>
          </div>
          {neededForTarget === null ? (
            <p className="mt-5 text-sm text-ink-soft">Enter the credit hours you still have to take (a BS has about 130).</p>
          ) : neededForTarget > 4 ? (
            <p className="mt-5 text-sm">
              Not reachable: you would need a GPA of {neededForTarget.toFixed(2)}, above the 4.00 maximum. Repeating
              low-grade courses can still lift it, since only the latest attempt counts.
            </p>
          ) : (
            <p className="mt-5">
              <span className="block text-sm text-ink-soft">Average GPA you need in what is left</span>
              <span className="stat-number ink-gradient text-5xl tabular-nums">{Math.max(0, neededForTarget).toFixed(2)}</span>
            </p>
          )}
        </Panel>
      </div>

      <Panel
        title="What do I need in the final?"
        note="Enter each part of the course as your teacher weighted it in the course outline. The final is whatever weight is left."
      >
        <div className="grid gap-2">
          <div className="hidden grid-cols-[1fr_5rem_5rem_5rem_2rem] gap-2 text-xs font-semibold text-ink-soft sm:grid">
            <span>Part</span>
            <span className="text-center">Weight %</span>
            <span className="text-center">Your marks</span>
            <span className="text-center">Out of</span>
            <span />
          </div>
          {parts.map((p, i) => (
            <div key={p.id} className="grid grid-cols-[1fr_3.5rem_3.5rem_3.5rem_1.5rem] items-center gap-2 sm:grid-cols-[1fr_5rem_5rem_5rem_2rem]">
              <input
                aria-label={`Part ${i + 1} name`}
                value={p.label}
                onChange={(e) => setParts(parts.map((x) => (x.id === p.id ? { ...x, label: e.target.value } : x)))}
                className="field py-1.5"
              />
              <Num label={`${p.label} weight`} value={p.weight} onChange={(v) => setParts(parts.map((x) => (x.id === p.id ? { ...x, weight: Number(v) || 0 } : x)))} />
              <Num label={`${p.label} marks`} value={p.got} onChange={(v) => setParts(parts.map((x) => (x.id === p.id ? { ...x, got: v } : x)))} />
              <Num label={`${p.label} out of`} value={p.outOf} onChange={(v) => setParts(parts.map((x) => (x.id === p.id ? { ...x, outOf: v } : x)))} />
              <button type="button" onClick={() => setParts(parts.filter((x) => x.id !== p.id))} aria-label={`Remove ${p.label}`} className="text-lg text-ink-soft hover:text-margin">
                ×
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setParts([...parts, { id: uid(), label: "Project", weight: 10, got: "", outOf: "" }])}
          className="btn btn-quiet mt-3 h-9 px-3 py-0 text-sm"
        >
          Add a part
        </button>

        <div className="mt-5 grid gap-5 sm:grid-cols-[1fr_1.3fr] sm:items-end">
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Total you are aiming for, out of 100</span>
            <Num label="Target total" value={aim} onChange={setAim} />
            <span className="text-xs text-ink-soft">
              FAST mostly grades on a curve, so use the cut-off your teacher shares, or a safe target such as 80.
            </span>
          </label>
          <div>
            <p className="text-sm text-ink-soft">
              So far {final.earned.toFixed(1)} of {final.used} marks. The final is worth {final.finalWeight}.
            </p>
            {final.used > 100 ? (
              <p className="mt-2 text-sm text-margin">The weights add up to more than 100. Check the course outline.</p>
            ) : final.need === null ? (
              <p className="mt-2 text-sm text-ink-soft">There is no weight left for a final.</p>
            ) : final.need > 100 ? (
              <p className="mt-2">Even full marks in the final reach {(final.earned + final.finalWeight).toFixed(1)}. Aim a little lower, or ask about bonus work.</p>
            ) : (
              <p className="mt-1">
                <span className="block text-sm text-ink-soft">You need in the final</span>
                <span className="stat-number ink-gradient text-5xl tabular-nums">{Math.max(0, final.need).toFixed(0)}%</span>
              </p>
            )}
            {!final.filled && <p className="mt-2 text-xs text-ink-soft">Parts with no marks yet are counted as zero.</p>}
          </div>
        </div>
      </Panel>
    </div>
  );
}
