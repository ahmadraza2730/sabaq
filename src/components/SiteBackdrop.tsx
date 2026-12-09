"use client";

import { usePathname } from "next/navigation";
import { CodeSpace } from "@/components/CodeSpace";

// A faint moving background on the landing and sign-in pages only.
// Every other page stays plain so text is easy to read.
const LOUD = new Set(["/", "/login", "/onboarding"]);

export function SiteBackdrop() {
  const path = usePathname() ?? "/";
  const loud = LOUD.has(path);
  if (!loud) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 transition-opacity duration-700"
      style={{ opacity: 0.35 }}
    >
      <CodeSpace density={0.45} />
      {/* A soft wash down the middle column, where the reading happens. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_42%,color-mix(in_srgb,var(--color-paper)_70%,transparent)_0%,color-mix(in_srgb,var(--color-paper)_20%,transparent)_70%,transparent_100%)]" />
    </div>
  );
}
