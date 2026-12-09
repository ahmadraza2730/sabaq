"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Item = { title: string; sub: string; dates: string; points: string };
type Cv = {
  name: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  links: string;
  education: Item[];
  experience: Item[];
  projects: Item[];
  skills: string;
  achievements: string;
};

const KEY = "sabaq:cv";
const EMPTY_ITEM: Item = { title: "", sub: "", dates: "", points: "" };
const START: Cv = {
  name: "",
  headline: "Computer Science student, FAST-NUCES",
  email: "",
  phone: "",
  location: "",
  links: "",
  education: [{ title: "BS Computer Science", sub: "FAST-NUCES, Islamabad", dates: "2024 – 2028", points: "CGPA 3.4 / 4.0" }],
  experience: [],
  projects: [{ title: "", sub: "", dates: "", points: "" }],
  skills: "C++, Java, Python, SQL, Git",
  achievements: "",
};

function lines(text: string) {
  return text
    .split("\n")
    .map((l) => l.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
}

function asText(cv: Cv) {
  const block = (title: string, items: Item[]) =>
    items.filter((i) => i.title).length
      ? `${title}\n${items
          .filter((i) => i.title)
          .map((i) => `${i.title} | ${i.sub} | ${i.dates}\n${lines(i.points).map((p) => `- ${p}`).join("\n")}`)
          .join("\n")}`
      : "";
  return [
    `${cv.name}\n${cv.headline}\n${[cv.email, cv.phone, cv.location, cv.links].filter(Boolean).join(" | ")}`,
    block("EDUCATION", cv.education),
    block("EXPERIENCE", cv.experience),
    block("PROJECTS", cv.projects),
    cv.skills && `SKILLS\n${cv.skills}`,
    cv.achievements && `ACHIEVEMENTS\n${lines(cv.achievements).map((p) => `- ${p}`).join("\n")}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function CvBuilder({ signedIn }: { signedIn: boolean }) {
  const [cv, setCv] = useState<Cv>(START);
  const [loaded, setLoaded] = useState(false);
  const [review, setReview] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setCv({ ...START, ...(JSON.parse(raw) as Cv) });
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(cv));
    } catch {}
  }, [cv, loaded]);

  const set = (key: keyof Cv, value: string) => setCv({ ...cv, [key]: value });
  const setItem = (key: "education" | "experience" | "projects", i: number, field: keyof Item, value: string) =>
    setCv({ ...cv, [key]: cv[key].map((it, k) => (k === i ? { ...it, [field]: value } : it)) });
  const addItem = (key: "education" | "experience" | "projects") => setCv({ ...cv, [key]: [...cv[key], { ...EMPTY_ITEM }] });
  const removeItem = (key: "education" | "experience" | "projects", i: number) => setCv({ ...cv, [key]: cv[key].filter((_, k) => k !== i) });

  async function askReview() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/cv-review", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cv: asText(cv) }),
      });
      const data = (await res.json()) as { points?: string[]; error?: string };
      if (!res.ok || !data.points) throw new Error(data.error ?? "Could not review the CV.");
      setReview(data.points);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not review the CV.");
    } finally {
      setBusy(false);
    }
  }

  const section = (key: "education" | "experience" | "projects", label: string, titleHint: string, subHint: string) => (
    <fieldset className="grid gap-3">
      <legend className="font-display text-lg font-bold">{label}</legend>
      {cv[key].map((it, i) => (
        <div key={i} className="grid gap-2 rounded-lg border border-rule p-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <input value={it.title} onChange={(e) => setItem(key, i, "title", e.target.value)} placeholder={titleHint} className="field" />
            <input value={it.sub} onChange={(e) => setItem(key, i, "sub", e.target.value)} placeholder={subHint} className="field" />
          </div>
          <input value={it.dates} onChange={(e) => setItem(key, i, "dates", e.target.value)} placeholder="Dates, such as Jun 2026 – Aug 2026" className="field" />
          <textarea
            value={it.points}
            onChange={(e) => setItem(key, i, "points", e.target.value)}
            rows={3}
            placeholder="One point per line. Start with a verb and add a number: Built…, Cut load time by 40%…"
            className="field"
          />
          <button type="button" onClick={() => removeItem(key, i)} className="justify-self-end text-xs text-ink-soft hover:text-margin hover:underline">
            Remove
          </button>
        </div>
      ))}
      <button type="button" onClick={() => addItem(key)} className="btn btn-quiet h-9 justify-self-start px-3 py-0 text-sm">
        Add {label.toLowerCase().replace(/s$/, "")}
      </button>
    </fieldset>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
      <form className="grid content-start gap-6 print:hidden" onSubmit={(e) => e.preventDefault()}>
        <fieldset className="grid gap-2">
          <legend className="font-display text-lg font-bold">About you</legend>
          <input value={cv.name} onChange={(e) => set("name", e.target.value)} placeholder="Full name" className="field" />
          <input value={cv.headline} onChange={(e) => set("headline", e.target.value)} placeholder="Headline" className="field" />
          <div className="grid gap-2 sm:grid-cols-2">
            <input value={cv.email} onChange={(e) => set("email", e.target.value)} placeholder="Email" className="field" />
            <input value={cv.phone} onChange={(e) => set("phone", e.target.value)} placeholder="Phone" className="field" />
            <input value={cv.location} onChange={(e) => set("location", e.target.value)} placeholder="City" className="field" />
            <input value={cv.links} onChange={(e) => set("links", e.target.value)} placeholder="LinkedIn, GitHub, portfolio" className="field" />
          </div>
        </fieldset>
        {section("education", "Education", "Degree", "University and campus")}
        {section("experience", "Experience", "Role", "Company or society")}
        {section("projects", "Projects", "Project name", "Tools, such as React, Supabase")}
        <fieldset className="grid gap-2">
          <legend className="font-display text-lg font-bold">Skills</legend>
          <textarea value={cv.skills} onChange={(e) => set("skills", e.target.value)} rows={2} placeholder="Comma separated" className="field" />
        </fieldset>
        <fieldset className="grid gap-2">
          <legend className="font-display text-lg font-bold">Achievements</legend>
          <textarea
            value={cv.achievements}
            onChange={(e) => set("achievements", e.target.value)}
            rows={3}
            placeholder="One per line: Dean's list, NaSCon finalist, LeetCode 300 solved"
            className="field"
          />
        </fieldset>
      </form>

      <div className="grid content-start gap-4">
        <div className="flex flex-wrap gap-2 print:hidden">
          <button type="button" onClick={() => window.print()} className="btn">
            Download as PDF
          </button>
          {signedIn ? (
            <button type="button" onClick={askReview} disabled={busy} className="btn btn-quiet">
              {busy ? "Reviewing…" : "Get feedback"}
            </button>
          ) : (
            <Link href="/login?next=/cv" className="btn btn-quiet">
              Sign in for feedback
            </Link>
          )}
          <button
            type="button"
            onClick={() => confirm("Clear the whole CV?") && setCv(START)}
            className="ml-auto text-xs text-ink-soft hover:text-margin hover:underline"
          >
            Start over
          </button>
        </div>
        {error && (
          <p role="alert" className="rounded border border-margin/50 p-2.5 text-sm text-margin print:hidden">
            {error}
          </p>
        )}
        {review && (
          <div className="sheet sheet-tight p-4 text-sm print:hidden">
            <p className="font-semibold">Feedback</p>
            <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-ink-soft">
              {review.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </div>
        )}

        <article id="cv-print" className="rounded-lg bg-white p-8 font-sans text-[13px] leading-snug text-neutral-900 shadow-lg print:rounded-none print:p-0 print:shadow-none">
          <header className="border-b border-neutral-300 pb-2 text-center">
            <h2 className="text-2xl font-bold tracking-tight">{cv.name || "Your name"}</h2>
            {cv.headline && <p className="text-neutral-600">{cv.headline}</p>}
            <p className="mt-1 text-[12px] text-neutral-600">{[cv.email, cv.phone, cv.location, cv.links].filter(Boolean).join("  |  ")}</p>
          </header>
          {(
            [
              ["Education", cv.education],
              ["Experience", cv.experience],
              ["Projects", cv.projects],
            ] as [string, Item[]][]
          ).map(([label, items]) =>
            items.some((i) => i.title) ? (
              <section key={label} className="mt-3">
                <h3 className="border-b border-neutral-300 text-[12px] font-bold tracking-wide text-neutral-700">{label}</h3>
                {items
                  .filter((i) => i.title)
                  .map((i, k) => (
                    <div key={k} className="mt-1.5">
                      <p className="flex justify-between gap-3">
                        <span>
                          <span className="font-semibold">{i.title}</span>
                          {i.sub && <span className="text-neutral-600"> · {i.sub}</span>}
                        </span>
                        <span className="shrink-0 text-neutral-600">{i.dates}</span>
                      </p>
                      {lines(i.points).length > 0 && (
                        <ul className="mt-0.5 list-disc pl-5">
                          {lines(i.points).map((p, n) => (
                            <li key={n}>{p}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
              </section>
            ) : null,
          )}
          {cv.skills && (
            <section className="mt-3">
              <h3 className="border-b border-neutral-300 text-[12px] font-bold tracking-wide text-neutral-700">Skills</h3>
              <p className="mt-1">{cv.skills}</p>
            </section>
          )}
          {lines(cv.achievements).length > 0 && (
            <section className="mt-3">
              <h3 className="border-b border-neutral-300 text-[12px] font-bold tracking-wide text-neutral-700">Achievements</h3>
              <ul className="mt-1 list-disc pl-5">
                {lines(cv.achievements).map((p, n) => (
                  <li key={n}>{p}</li>
                ))}
              </ul>
            </section>
          )}
        </article>
        <p className="text-xs text-ink-soft print:hidden">Saved on this device as you type. In the print window, choose &ldquo;Save as PDF&rdquo;.</p>
      </div>
    </div>
  );
}
