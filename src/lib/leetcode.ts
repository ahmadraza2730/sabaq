import data from "@/data/leetcode.json";

export type LeetCodeProblem = {
  id: number;
  title: string;
  slug: string;
  level: "Easy" | "Medium" | "Hard";
  premium: boolean;
  category: string;
  topics: string[];
  topicSlugs: string[];
};

const LEVELS = ["Easy", "Medium", "Hard"] as const;
const TOPICS = data.topics as [string, string][];
const CATEGORIES = data.categories as string[];

const ALL: LeetCodeProblem[] = (data.problems as [number, string, string, number, number, number, number[]][]).map(
  ([id, title, slug, level, premium, category, topics]) => ({
    id,
    title,
    slug,
    level: LEVELS[level],
    premium: premium === 1,
    category: CATEGORIES[category],
    topics: topics.map((t) => TOPICS[t][0]),
    topicSlugs: topics.map((t) => TOPICS[t][1]),
  }),
);

export const LEETCODE_UPDATED = data.updated;

export function listLeetCode() {
  return ALL;
}

export function leetCodeUrl(slug: string) {
  return `https://leetcode.com/problems/${slug}/`;
}

/** FAST courses mapped to the LeetCode topics that practise them. */
export const COURSE_SETS: Record<string, { name: string; short: string; course: string; topics?: string[]; category?: string }> = {
  pf: { name: "Programming Fundamentals", short: "PF", course: "CS1002", topics: ["array", "string", "math", "simulation", "matrix"] },
  oop: { name: "Object Oriented Programming", short: "OOP", course: "CS1004", topics: ["design", "iterator"] },
  ds: {
    name: "Data Structures", short: "Data Structures",
    course: "CS2001",
    topics: ["linked-list", "doubly-linked-list", "stack", "queue", "tree", "binary-tree", "binary-search-tree", "hash-table", "heap-priority-queue", "trie"],
  },
  algo: {
    name: "Design and Analysis of Algorithms", short: "Algorithms",
    course: "CS2009",
    topics: ["dynamic-programming", "greedy", "divide-and-conquer", "backtracking", "graph", "shortest-path", "sorting", "binary-search", "minimum-spanning-tree", "topological-sort"],
  },
  db: { name: "Database Systems", short: "Databases", course: "CS2005", category: "Database" },
  os: { name: "Operating Systems", short: "Operating Systems", course: "CS2006", category: "Concurrency" },
};

/** Topics with their problem counts, most common first. */
export function topicCounts() {
  const counts = new Map<string, { name: string; slug: string; count: number }>();
  for (const p of ALL) {
    p.topicSlugs.forEach((slug, i) => {
      const row = counts.get(slug) ?? { name: p.topics[i], slug, count: 0 };
      row.count++;
      counts.set(slug, row);
    });
  }
  return [...counts.values()].filter((t) => t.count >= 5).sort((a, b) => b.count - a.count);
}

export type LeetCodeFilter = { q?: string; level?: string; topic?: string; course?: string; free?: boolean };

export function filterLeetCode(f: LeetCodeFilter) {
  const words = (f.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const set = f.course ? COURSE_SETS[f.course] : undefined;
  return ALL.filter((p) => {
    if (f.level && p.level.toLowerCase() !== f.level) return false;
    if (f.free && p.premium) return false;
    if (f.topic && !p.topicSlugs.includes(f.topic)) return false;
    if (set?.category && p.category !== set.category) return false;
    if (set?.topics && !p.topicSlugs.some((t) => set.topics!.includes(t))) return false;
    if (words.length) {
      const hay = `${p.id} ${p.title} ${p.topics.join(" ")}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });
}
