import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "You are offline" };

export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-xl pt-16 text-center">
      <h1 className="font-display text-4xl font-extrabold tracking-tight">
        You are <span className="ink-gradient">offline</span>
      </h1>
      <p className="mt-3 text-lg text-ink-soft">
        This page is not saved on your device yet. Pages you have opened before still work, and so do your saved
        past papers.
      </p>
      <Link href="/saved" className="btn mt-6">
        Open saved papers
      </Link>
    </div>
  );
}
