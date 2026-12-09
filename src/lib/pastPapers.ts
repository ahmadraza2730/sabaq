import "server-only";
import index from "@/data/pastPapers.json";

// FAST past papers from public, student-run GitHub archives. Sabaq does not
// copy the files: scripts/past_papers.py reads each repository's file list,
// keeps exam papers and quizzes, matches them to courses and drops copies of
// the same file. Every paper opens on GitHub, credited to its archive.

export type PastPaperKind =
  | "Sessional I"
  | "Sessional II"
  | "Mid"
  | "Final"
  | "Quiz"
  | "Assignment"
  | "Course outline"
  | "Other";

export type PaperSource = {
  repo: string;
  branch: string;
  campus: string | null;
  url: string;
};

export type PastPaper = {
  id: string;
  path: string;
  name: string; // file name without extension
  folder: string; // course name shown to students
  slug: string; // /past-papers/[slug]
  semester: number | null;
  courseCode: string | null;
  kind: PastPaperKind;
  term: string | null;
  year: number | null;
  solution: boolean;
  lab: boolean;
  ext: string;
  campus: string | null;
  source: PaperSource;
  viewUrl: string;
  downloadUrl: string;
  /** Direct file URL that allows cross-origin reads, for saving offline. */
  rawUrl: string;
};

type RawPaper = { s: number; p: string; c: string; k: string; t: string | null; y: number | null; sol: number; lab: number };
type RawIndex = {
  generated: string;
  sources: { repo: string; branch: string; campus: string | null }[];
  courses: Record<string, { name: string; code: string | null }>;
  papers: RawPaper[];
};

const data = index as RawIndex;

export const PAPER_SOURCES: PaperSource[] = data.sources.map((s) => ({
  ...s,
  url: `https://github.com/${s.repo}`,
}));
export const PAPERS_UPDATED = data.generated;

// Where each course sits in the BS CS roadmap (other programs' own courses use their semester).
const SEMESTER: Record<string, number> = {
  CL1000: 1, CS1002: 1, MT1003: 1, NS1001: 1, SS1012: 1, SS1013: 1, SS1007: 1,
  CS1004: 2, CS1005: 2, MT1008: 2, SS1014: 2, SS1015: 2,
  EE1005: 3, CS2001: 3, MT2005: 3, AI2001: 3, DS2005: 3,
  MT1004: 4, EE2003: 4, CS2006: 4, CS3004: 4, CS3005: 4, SS2043: 4, CS2004: 4, MG4011: 4,
  CS3001: 5, CS2009: 5, AI2002: 5, AI3001: 5, DS3001: 5,
  CS2005: 6, CS3009: 6, CS3002: 6, AI4002: 6, DS3004: 6,
  CS4075: 7, DS3005: 7, SE4092: 8,
};

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function encode(path: string) {
  return path.split("/").map(encodeURIComponent).join("/");
}

let cached: PastPaper[] | null = null;

const SEASON_ORDER: Record<string, number> = { Spring: 1, Summer: 2, Fall: 3 };

function sortPapers(a: PastPaper, b: PastPaper) {
  const y = (b.year ?? 0) - (a.year ?? 0);
  if (y) return y;
  const sa = SEASON_ORDER[a.term?.split(" ")[0] ?? ""] ?? 0;
  const sb = SEASON_ORDER[b.term?.split(" ")[0] ?? ""] ?? 0;
  if (sb !== sa) return sb - sa;
  return a.name.localeCompare(b.name);
}

export async function listPastPapers(): Promise<PastPaper[]> {
  if (cached) return cached;
  cached = data.papers
    .map((raw): PastPaper => {
      const source = PAPER_SOURCES[raw.s];
      const known = raw.c.startsWith("x:") ? null : data.courses[raw.c];
      const folder = known ? known.name : raw.c.slice(2).replace(/_/g, " ");
      const code = known?.code ?? null;
      const file = raw.p.split("/").pop() ?? raw.p;
      const ext = (file.match(/\.([a-z0-9]+)$/i)?.[1] ?? "").toLowerCase();
      const path = encode(raw.p);
      return {
        id: `${raw.s}:${raw.p}`,
        path: raw.p,
        name: file.replace(/(\.[a-z0-9]+)+$/i, ""),
        folder,
        slug: known ? raw.c : slugify(folder),
        semester: code ? (SEMESTER[code] ?? null) : null,
        courseCode: code,
        kind: raw.k as PastPaperKind,
        term: raw.t,
        year: raw.y,
        solution: raw.sol === 1,
        lab: raw.lab === 1,
        ext,
        campus: source.campus,
        source,
        viewUrl: `${source.url}/blob/${source.branch}/${path}`,
        downloadUrl: `${source.url}/raw/${source.branch}/${path}`,
        rawUrl: `https://raw.githubusercontent.com/${source.repo}/${source.branch}/${path}`,
      };
    })
    .sort(sortPapers);
  return cached;
}

export async function pastPapersForCourse(code: string): Promise<PastPaper[]> {
  const all = await listPastPapers();
  return all.filter((p) => p.courseCode === code.toUpperCase());
}

export async function pastPapersBySlug(slug: string): Promise<PastPaper[]> {
  const all = await listPastPapers();
  return all.filter((p) => p.slug === slug);
}

export type PaperCourse = {
  slug: string;
  name: string;
  code: string | null;
  semester: number | null;
  count: number;
  solved: number;
  campuses: string[];
  newest: number | null;
};

/** One entry per course that has papers, with counts and the campuses they come from. */
export async function listPaperCourses(): Promise<PaperCourse[]> {
  const map = new Map<string, PaperCourse>();
  for (const p of await listPastPapers()) {
    if (p.kind === "Course outline") continue;
    const c = map.get(p.slug) ?? {
      slug: p.slug,
      name: p.folder,
      code: p.courseCode,
      semester: p.semester,
      count: 0,
      solved: 0,
      campuses: [],
      newest: null,
    };
    c.count++;
    if (p.solution) c.solved++;
    if (p.campus && !c.campuses.includes(p.campus)) c.campuses.push(p.campus);
    if (p.year && (!c.newest || p.year > c.newest)) c.newest = p.year;
    map.set(p.slug, c);
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** How many archive papers each course code has, for badges. */
export async function pastPaperCounts(): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  for (const p of await listPastPapers()) {
    if (!p.courseCode || p.kind === "Course outline") continue;
    counts.set(p.courseCode, (counts.get(p.courseCode) ?? 0) + 1);
  }
  return counts;
}

export const KIND_ORDER: PastPaperKind[] = [
  "Final",
  "Mid",
  "Sessional II",
  "Sessional I",
  "Quiz",
  "Assignment",
  "Other",
  "Course outline",
];
