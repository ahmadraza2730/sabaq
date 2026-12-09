"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Deck } from "@/app/api/flashcards/route";

type Course = { slug: string; name: string; code: string | null };
type Progress = Record<number, { box: number; due: number }>;
type SavedDeck = Deck & { progress: Progress };

const KEY = "sabaq:decks";
const DAY = 86_400_000;
// Leitner boxes: a card you know waits longer before it comes back.
const WAIT = [0, 0, DAY, 3 * DAY, 7 * DAY, 16 * DAY];

function load(): SavedDeck[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SavedDeck[]) : [];
  } catch {
    return [];
  }
}

function save(decks: SavedDeck[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(decks));
  } catch {}
}

function dueCards(deck: SavedDeck, now: number) {
  return deck.cards.map((_, i) => i).filter((i) => (deck.progress[i]?.due ?? 0) <= now);
}

function mastered(deck: SavedDeck) {
  return deck.cards.filter((_, i) => (deck.progress[i]?.box ?? 1) >= 4).length;
}

export function Flashcards({ courses, signedIn, initialSlug }: { courses: Course[]; signedIn: boolean; initialSlug: string }) {
  const [decks, setDecks] = useState<SavedDeck[]>([]);
  const [slug, setSlug] = useState(courses.some((c) => c.slug === initialSlug) ? initialSlug : "");
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<{ deck: string; kind: "study" | "quiz" } | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    // Read saved decks once the page is in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDecks(load());
    setNow(Date.now());
  }, []);

  function update(next: SavedDeck[]) {
    setDecks(next);
    save(next);
  }

  async function make() {
    if (!slug) return setError("Pick a course first.");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, topic }),
      });
      const data = (await res.json()) as { deck?: Deck; error?: string };
      if (!res.ok || !data.deck) throw new Error(data.error ?? "Could not make the deck.");
      const deck: SavedDeck = { ...data.deck, progress: {} };
      update([deck, ...decks]);
      setNow(Date.now());
      setMode({ deck: deck.id, kind: "study" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not make the deck.");
    } finally {
      setBusy(false);
    }
  }

  const active = mode ? decks.find((d) => d.id === mode.deck) : null;
  if (active && mode?.kind === "study") {
    return (
      <Study
        deck={active}
        onGrade={(i, knew) => {
          const t = Date.now();
          const box = knew ? Math.min(5, (active.progress[i]?.box ?? 1) + 1) : 1;
          update(decks.map((d) => (d.id === active.id ? { ...d, progress: { ...d.progress, [i]: { box, due: t + WAIT[box] } } } : d)));
        }}
        onClose={() => {
          setNow(Date.now());
          setMode(null);
        }}
      />
    );
  }
  if (active && mode?.kind === "quiz") return <Quiz deck={active} onClose={() => setMode(null)} />;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <section>
        <h2 className="font-display text-2xl font-bold">Your decks</h2>
        {decks.length === 0 ? (
          <p className="sheet sheet-tight mt-3 p-5 text-ink-soft">No decks yet. Pick a course and make your first one.</p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {decks.map((d) => {
              const due = now ? dueCards(d, now).length : 0;
              return (
                <li key={d.id} className="sheet sheet-tight p-4">
                  <p className="font-semibold leading-snug">{d.course}</p>
                  <p className="text-sm text-ink-soft">
                    {d.topic || "Whole course"} · {d.cards.length} cards · {mastered(d)} learnt
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => setMode({ deck: d.id, kind: "study" })} className="btn h-9 px-3 py-0 text-sm">
                      {due > 0 ? `Study ${due} due` : "Study again"}
                    </button>
                    {d.quiz.length > 0 && (
                      <button type="button" onClick={() => setMode({ deck: d.id, kind: "quiz" })} className="btn btn-quiet h-9 px-3 py-0 text-sm">
                        Quiz
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => confirm(`Delete the ${d.course} deck?`) && update(decks.filter((x) => x.id !== d.id))}
                      className="ml-auto text-xs text-ink-soft hover:text-margin hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-4 text-sm text-ink-soft">
          Cards you get right come back after a day, then three, seven and sixteen. Cards you miss come back straight away. Decks are saved on this device.
        </p>
      </section>

      <aside className="sheet sheet-tight grid content-start gap-3 p-5">
        <h2 className="font-display text-xl font-bold">Make a deck</h2>
        <label className="grid gap-1 text-sm">
          <span className="font-semibold">Course</span>
          <select value={slug} onChange={(e) => setSlug(e.target.value)} className="field">
            <option value="">Pick a course</option>
            {courses.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
                {c.code ? ` (${c.code})` : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-semibold">Topic</span>
          <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={80} placeholder="Optional, such as AVL trees" className="field" />
        </label>
        {signedIn ? (
          <button type="button" onClick={make} disabled={busy} className="btn">
            {busy ? "Writing your cards…" : "Make flashcards"}
          </button>
        ) : (
          <Link href="/login?next=/flashcards" className="btn">
            Sign in to make flashcards
          </Link>
        )}
        {busy && <p className="text-sm text-ink-soft">Reading the course notes and past papers. This takes about half a minute.</p>}
        {error && (
          <p role="alert" className="rounded border border-margin/50 p-2.5 text-sm text-margin">
            {error}
          </p>
        )}
      </aside>
    </div>
  );
}

function Study({ deck, onGrade, onClose }: { deck: SavedDeck; onGrade: (i: number, knew: boolean) => void; onClose: () => void }) {
  const [queue, setQueue] = useState<number[]>(() => {
    const due = dueCards(deck, Date.now());
    return due.length ? due : deck.cards.map((_, i) => i);
  });
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const i = queue[0];

  function grade(knew: boolean) {
    onGrade(i, knew);
    setFlipped(false);
    setDone(done + (knew ? 1 : 0));
    setQueue(knew ? queue.slice(1) : [...queue.slice(1), i]);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between gap-3 text-sm text-ink-soft">
        <button type="button" onClick={onClose} className="ink-link">
          All decks
        </button>
        <span>
          {deck.course} · {queue.length} left
        </span>
      </div>
      {i === undefined ? (
        <div className="sheet mt-4 p-8 text-center">
          <p className="font-display text-2xl font-bold">All done for now</p>
          <p className="mt-2 text-ink-soft">You got {done} cards right. The ones you know will come back in a few days.</p>
          <button type="button" onClick={onClose} className="btn mt-5">
            Back to decks
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setFlipped(!flipped)}
            className="sheet mt-4 grid min-h-64 w-full cursor-pointer place-items-center p-8 text-center"
            aria-label={flipped ? "Show the question" : "Show the answer"}
          >
            <span>
              <span className="block text-xs font-semibold text-ink-soft">{flipped ? "Answer" : "Question"}</span>
              <span className={`mt-3 block whitespace-pre-wrap ${flipped ? "text-lg" : "font-display text-2xl font-bold"}`}>
                {flipped ? deck.cards[i].a : deck.cards[i].q}
              </span>
              {!flipped && <span className="mt-4 block text-sm text-ink-soft">Tap to see the answer</span>}
            </span>
          </button>
          {flipped && (
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => grade(false)} className="btn btn-quiet">
                Not yet
              </button>
              <button type="button" onClick={() => grade(true)} className="btn">
                Got it
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Quiz({ deck, onClose }: { deck: SavedDeck; onClose: () => void }) {
  const [n, setN] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const q = deck.quiz[n];

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between gap-3 text-sm text-ink-soft">
        <button type="button" onClick={onClose} className="ink-link">
          All decks
        </button>
        <span>
          {deck.course} · {Math.min(n + 1, deck.quiz.length)} of {deck.quiz.length}
        </span>
      </div>
      {!q ? (
        <div className="sheet mt-4 p-8 text-center">
          <p className="font-display text-2xl font-bold">
            {score} out of {deck.quiz.length}
          </p>
          <p className="mt-2 text-ink-soft">{score === deck.quiz.length ? "Full marks." : "Study the cards again and retry."}</p>
          <button type="button" onClick={onClose} className="btn mt-5">
            Back to decks
          </button>
        </div>
      ) : (
        <div className="sheet mt-4 p-6">
          <p className="font-display text-xl font-bold">{q.q}</p>
          <ul className="mt-4 grid gap-2">
            {q.options.map((o, k) => {
              const show = picked !== null;
              const tone = show && k === q.answer ? "border-ok bg-ok/10" : show && k === picked ? "border-margin bg-margin/10" : "border-rule hover:border-ink";
              return (
                <li key={k}>
                  <button
                    type="button"
                    disabled={show}
                    onClick={() => {
                      setPicked(k);
                      if (k === q.answer) setScore(score + 1);
                    }}
                    className={`w-full rounded-lg border px-4 py-2.5 text-left ${tone}`}
                  >
                    {o}
                  </button>
                </li>
              );
            })}
          </ul>
          {picked !== null && (
            <>
              <p className="mt-4 text-sm text-ink-soft">{q.why}</p>
              <button
                type="button"
                onClick={() => {
                  setPicked(null);
                  setN(n + 1);
                }}
                className="btn mt-4"
              >
                {n + 1 < deck.quiz.length ? "Next question" : "See score"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
