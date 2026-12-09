"use client";

import { useSyncExternalStore } from "react";

const KEY = "sabaq:lc-solved";
const listeners = new Set<() => void>();
let cache: string | null = null;
let parsed = new Set<number>();

function read() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (raw !== cache) {
    cache = raw;
    try {
      parsed = new Set<number>(raw ? JSON.parse(raw) : []);
    } catch {
      parsed = new Set();
    }
  }
  return parsed;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const EMPTY = new Set<number>();

function useSolved() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

function toggle(id: number) {
  const next = new Set(read());
  if (next.has(id)) next.delete(id);
  else next.add(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...next]));
  } catch {}
  listeners.forEach((l) => l());
}

export function SolvedBox({ id, title }: { id: number; title: string }) {
  const solved = useSolved().has(id);
  return (
    <button
      type="button"
      onClick={() => toggle(id)}
      aria-pressed={solved}
      aria-label={solved ? `Mark ${title} as not solved` : `Mark ${title} as solved`}
      title={solved ? "Solved" : "Mark as solved"}
      className={`grid size-6 shrink-0 cursor-pointer place-items-center rounded-md border text-xs font-bold transition-colors ${
        solved ? "border-ok bg-ok text-white" : "border-rule text-transparent hover:border-ok hover:text-ok"
      }`}
    >
      ✓
    </button>
  );
}

export function SolvedCount({ total }: { total: number }) {
  const count = useSolved().size;
  return (
    <span>
      <span className="font-semibold text-ink tabular-nums">{count}</span> of {total.toLocaleString()} marked solved on this device
    </span>
  );
}
