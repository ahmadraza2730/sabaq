"use client";

import { useMemo, useState } from "react";
import type { CampusCode, CampusInfo, FacultyMember } from "@/lib/faculty";

const RANK_ORDER = [
  "Professor",
  "Associate Professor",
  "Assistant Professor",
  "Senior Lecturer",
  "Lecturer",
  "Instructor",
  "Lab Engineer",
  "Adjunct",
  "Other",
];

const PAGE = 48;

function initials(name: string) {
  const parts = name
    .replace(/^(Prof\.|Dr\.|Mr\.|Ms\.?|Mrs\.|Engr\.|Syed|Hafiz|Hafiza|Muhammad|M\.)\s+/gi, "")
    .replace(/^(Dr\.|Engr\.)\s+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          window.setTimeout(() => setDone(false), 1500);
        } catch {
          /* clipboard blocked: the address is still visible to select */
        }
      }}
      className="rounded border border-rule px-2 py-0.5 text-xs font-semibold text-ink-soft hover:border-ultra hover:text-ultra"
      aria-label={`Copy ${text}`}
    >
      {done ? "Copied" : "Copy"}
    </button>
  );
}

function Card({ p, campus }: { p: FacultyMember; campus: CampusInfo }) {
  return (
    <li className="lift sheet sheet-tight relative flex flex-col p-4 pl-6">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,var(--color-ultra),var(--color-ultra-2))] font-display text-sm font-bold text-white"
        >
          {initials(p.n)}
        </span>
        <div className="min-w-0">
          <p className="font-display font-bold leading-snug">{p.n}</p>
          <p className="text-sm text-ink-soft">{p.r}</p>
        </div>
      </div>
      <p className="mt-2 text-xs text-ink-soft">
        {p.d} · {campus.name}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {p.h === 1 && (
          <span className="rounded border border-margin/40 px-1.5 py-0.5 text-[11px] font-semibold text-margin">Head</span>
        )}
        {p.s === 1 && (
          <span className="rounded border border-ok/40 px-1.5 py-0.5 text-[11px] font-semibold text-ok">PhD supervisor</span>
        )}
        {p.l === 1 && (
          <span className="rounded border border-rule px-1.5 py-0.5 text-[11px] font-semibold text-ink-soft">On leave</span>
        )}
      </div>
      <div className="mt-auto pt-3 text-sm">
        {p.e ? (
          <span className="flex flex-wrap items-center gap-2">
            <a href={`mailto:${p.e}`} className="break-all font-medium text-ultra hover:underline">
              {p.e}
            </a>
            <CopyButton text={p.e} />
          </span>
        ) : campus.email ? (
          <span className="text-ink-soft">
            Campus office:{" "}
            <a href={`mailto:${campus.email}`} className="font-medium text-ultra hover:underline">
              {campus.email}
            </a>
          </span>
        ) : (
          <span className="text-ink-soft">No university email listed</span>
        )}
        <span className="mt-1 flex flex-wrap gap-x-4 text-xs text-ink-soft">
          {p.x && <span>Ext. {p.x}</span>}
          {p.p && (
            <a href={p.p} target="_blank" rel="noopener noreferrer" className="ink-link font-semibold text-ink">
              Official profile
            </a>
          )}
        </span>
      </div>
    </li>
  );
}

export function FacultyDirectory({
  people,
  campuses,
  defaultCampus,
  initialQuery = "",
}: {
  people: FacultyMember[];
  campuses: Record<CampusCode, CampusInfo>;
  defaultCampus: CampusCode | "all";
  initialQuery?: string;
}) {
  const [campus, setCampus] = useState<CampusCode | "all">(defaultCampus);
  const [dept, setDept] = useState("all");
  const [rank, setRank] = useState("all");
  const [onlyHeads, setOnlyHeads] = useState(false);
  const [onlySupervisors, setOnlySupervisors] = useState(false);
  const [text, setText] = useState(initialQuery);
  const [shown, setShown] = useState(PAGE);

  const inCampus = campus === "all" ? people : people.filter((p) => p.c === campus);
  const departments = [...new Set(inCampus.map((p) => p.d))].sort();
  const ranks = RANK_ORDER.filter((r) => inCampus.some((p) => p.k === r));

  const results = useMemo(() => {
    const words = text.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return inCampus
      .filter(
        (p) =>
          (dept === "all" || p.d === dept) &&
          (rank === "all" || p.k === rank) &&
          (!onlyHeads || p.h === 1) &&
          (!onlySupervisors || p.s === 1) &&
          words.every((w) => {
            // Match the start of a word, so "hammad" finds Hammad but not every Muhammad.
            const hay = ` ${p.n} ${p.e ?? ""} ${p.r} ${p.d}`.toLowerCase().replace(/[.@()&,-]/g, " ");
            return hay.includes(` ${w}`);
          }),
      )
      .sort(
        (a, b) =>
          b.h - a.h ||
          RANK_ORDER.indexOf(a.k) - RANK_ORDER.indexOf(b.k) ||
          a.n.replace(/^\S+\.\s*/, "").localeCompare(b.n.replace(/^\S+\.\s*/, "")),
      );
  }, [inCampus, dept, rank, onlyHeads, onlySupervisors, text]);

  const reset = (fn: () => void) => {
    fn();
    setShown(PAGE);
  };

  const codes = Object.keys(campuses) as CampusCode[];

  return (
    <div>
      <div className="sheet sheet-tight grid gap-3 p-4 pl-6 text-sm">
        <label htmlFor="fq" className="sr-only">Search faculty</label>
        <input
          id="fq"
          type="search"
          value={text}
          onChange={(e) => reset(() => setText(e.target.value))}
          placeholder="Name, email or subject area, such as Hammad Majeed or data science"
          className="field py-2.5"
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 w-16 text-ink-soft">Campus</span>
          {(["all", ...codes] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={campus === c}
              onClick={() =>
                reset(() => {
                  setCampus(c);
                  setDept("all");
                })
              }
              className={`rounded border px-2.5 py-1 font-semibold ${
                campus === c ? "border-transparent bg-ink text-sheet" : "border-rule bg-sheet hover:border-ultra"
              }`}
            >
              {c === "all" ? "All" : campuses[c].name}
              <span className="ml-1 font-normal tabular-nums opacity-70">
                {c === "all" ? people.length : people.filter((p) => p.c === c).length}
              </span>
            </button>
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="grid gap-1">
            <span className="text-ink-soft">Department</span>
            <select value={dept} onChange={(e) => reset(() => setDept(e.target.value))} className="field py-2">
              <option value="all">All departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1">
            <span className="text-ink-soft">Designation</span>
            <select value={rank} onChange={(e) => reset(() => setRank(e.target.value))} className="field py-2">
              <option value="all">All designations</option>
              {ranks.map((r) => (
                <option key={r} value={r}>
                  {r === "Other" ? "Other" : `${r}s`}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <label className="flex cursor-pointer items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={onlyHeads}
              onChange={(e) => reset(() => setOnlyHeads(e.target.checked))}
              className="size-4 accent-[var(--color-ultra)]"
            />
            Heads of department and school
          </label>
          <label className="flex cursor-pointer items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={onlySupervisors}
              onChange={(e) => reset(() => setOnlySupervisors(e.target.checked))}
              className="size-4 accent-[var(--color-ultra)]"
            />
            HEC approved PhD supervisors
          </label>
          <span className="ml-auto text-ink-soft" aria-live="polite">
            {results.length} {results.length === 1 ? "person" : "people"}
          </span>
        </div>
      </div>

      {results.length === 0 ? (
        <p className="mt-8 text-ink-soft">
          Nobody matches. Try fewer words, or set the campus to All.
        </p>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.slice(0, shown).map((p) => (
            <Card key={`${p.c}:${p.d}:${p.n}`} p={p} campus={campuses[p.c]} />
          ))}
        </ul>
      )}

      {results.length > shown && (
        <div className="mt-6 text-center">
          <button type="button" onClick={() => setShown((s) => s + PAGE * 2)} className="btn btn-quiet">
            Show more ({results.length - shown} left)
          </button>
        </div>
      )}
    </div>
  );
}
