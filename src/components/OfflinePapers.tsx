"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

// Past papers saved for offline reading. Each file is fetched straight from
// GitHub (raw.githubusercontent.com allows it) and kept in the browser's
// own storage on this device; Sabaq's servers never hold a copy.

const CACHE = "sabaq-papers";
const LIST = "sabaq:saved-papers";

export type SavedPaper = { url: string; name: string; course: string; term: string | null; ext: string; savedAt: number };

function readList(): SavedPaper[] {
  try {
    return JSON.parse(localStorage.getItem(LIST) ?? "[]") as SavedPaper[];
  } catch {
    return [];
  }
}

function writeList(list: SavedPaper[]) {
  try {
    localStorage.setItem(LIST, JSON.stringify(list));
    window.dispatchEvent(new Event("sabaq:saved-changed"));
  } catch {
    /* storage blocked */
  }
}

const supported = () => typeof window !== "undefined" && "caches" in window;

/** Register the service worker once per page load. */
export function RegisterServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}

export function SaveOfflineButton({ paper }: { paper: Omit<SavedPaper, "savedAt"> }) {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    const sync = () => setState((s) => (readList().some((p) => p.url === paper.url) ? "saved" : s === "saved" ? "idle" : s));
    sync();
    window.addEventListener("sabaq:saved-changed", sync);
    return () => window.removeEventListener("sabaq:saved-changed", sync);
  }, [paper.url]);

  if (!supported()) return null;

  async function save() {
    if (state === "saved") {
      const cache = await caches.open(CACHE);
      await cache.delete(paper.url);
      writeList(readList().filter((p) => p.url !== paper.url));
      setState("idle");
      return;
    }
    setState("saving");
    try {
      const res = await fetch(paper.url, { mode: "cors" });
      if (!res.ok) throw new Error(String(res.status));
      const cache = await caches.open(CACHE);
      await cache.put(paper.url, res);
      writeList([{ ...paper, savedAt: Date.now() }, ...readList().filter((p) => p.url !== paper.url)]);
      setState("saved");
    } catch {
      setState("error");
    }
  }

  return (
    <button
      type="button"
      onClick={save}
      disabled={state === "saving"}
      title={state === "saved" ? "Saved on this device. Tap to remove." : "Keep a copy on this device for offline reading"}
      className={`btn h-8 px-3 py-0 text-sm ${state === "saved" ? "btn-quiet text-ok" : "btn-quiet"}`}
    >
      {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : state === "error" ? "Retry" : "Save offline"}
    </button>
  );
}

export function SavedPapersList() {
  const [list, setList] = useState<SavedPaper[] | null>(null);
  const [opening, setOpening] = useState("");

  useEffect(() => {
    const sync = () => setList(readList());
    sync();
    window.addEventListener("sabaq:saved-changed", sync);
    return () => window.removeEventListener("sabaq:saved-changed", sync);
  }, []);

  async function open(p: SavedPaper) {
    setOpening(p.url);
    try {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(p.url);
      if (!hit) throw new Error("missing");
      const blob = await hit.blob();
      const type = p.ext === "pdf" ? "application/pdf" : blob.type;
      const url = URL.createObjectURL(new Blob([blob], { type }));
      window.open(url, "_blank", "noopener");
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      alertMissing(p);
    } finally {
      setOpening("");
    }
  }

  function alertMissing(p: SavedPaper) {
    writeList(readList().filter((x) => x.url !== p.url));
  }

  async function remove(p: SavedPaper) {
    const cache = await caches.open(CACHE);
    await cache.delete(p.url);
    writeList(readList().filter((x) => x.url !== p.url));
  }

  if (list === null) return null;
  if (!supported()) return <p className="text-ink-soft">This browser cannot save papers for offline use.</p>;
  if (list.length === 0) {
    return (
      <div className="sheet sheet-tight p-5 pl-7">
        <p className="font-semibold">Nothing saved yet</p>
        <p className="mt-1 text-sm text-ink-soft">
          Open any course&apos;s past papers and tap <span className="font-semibold">Save offline</span>. They will be here
          even with no internet, like in the exam hall corridor.
        </p>
        <Link href="/past-papers" className="btn mt-4">
          Browse past papers
        </Link>
      </div>
    );
  }

  const groups = [...new Set(list.map((p) => p.course))].sort();
  return (
    <div className="grid gap-6">
      {groups.map((g) => (
        <section key={g}>
          <h2 className="mb-2 font-display text-lg font-bold">{g}</h2>
          <ul className="sheet">
            {list
              .filter((p) => p.course === g)
              .map((p) => (
                <li key={p.url} className="line">
                  <span className="in-margin text-xs font-semibold uppercase text-ink-soft">{p.ext}</span>
                  <span className="flex flex-wrap items-center justify-between gap-3">
                    <span>
                      <span className="font-medium">{p.name.replace(/_/g, " ")}</span>
                      {p.term && <span className="ml-2 text-xs text-ink-soft">{p.term}</span>}
                    </span>
                    <span className="flex gap-2">
                      <button type="button" onClick={() => open(p)} className="btn h-8 px-3 py-0 text-sm">
                        {opening === p.url ? "Opening…" : "Open"}
                      </button>
                      <button type="button" onClick={() => remove(p)} className="btn btn-quiet h-8 px-3 py-0 text-sm">
                        Remove
                      </button>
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

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** "Install Sabaq" for browsers that support it, with iPhone instructions otherwise. */
export function InstallButton({ className = "btn" }: { className?: string }) {
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return <p className="text-sm font-semibold text-ok">Sabaq is installed on this device.</p>;
  if (prompt) {
    return (
      <button
        type="button"
        className={className}
        onClick={async () => {
          await prompt.prompt();
          const choice = await prompt.userChoice;
          if (choice.outcome === "accepted") setInstalled(true);
          setPrompt(null);
        }}
      >
        Install Sabaq
      </button>
    );
  }
  return (
    <div>
      <button type="button" className={className} onClick={() => setHelp((h) => !h)}>
        How to install
      </button>
      {help && (
        <p className="mt-2 max-w-sm text-sm text-ink-soft">
          {ios
            ? "In Safari, tap the Share button, then Add to Home Screen."
            : "In Chrome or Edge, open the browser menu and choose Install app or Add to Home screen."}
        </p>
      )}
    </div>
  );
}
