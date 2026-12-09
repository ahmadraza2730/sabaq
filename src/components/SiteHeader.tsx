"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { signOut } from "@/app/actions";
import { SearchButton } from "@/components/CommandPalette";
import { Logo } from "@/components/Logo";
import { NotificationBell } from "@/components/NotificationBell";
import { ThemeToggle } from "@/components/ThemeToggle";

type Link_ = { href: string; label: string; hint?: string };

const PRIMARY: Link_[] = [
  { href: "/u/fast-nuces", label: "Courses" },
  { href: "/past-papers", label: "Past papers" },
  { href: "/practice", label: "Practice" },
  { href: "/tasks", label: "My work" },
];

export const TOOL_GROUPS: { title: string; links: Link_[] }[] = [
  {
    title: "Study",
    links: [
      { href: "/assistant", label: "Study assistant", hint: "Ask about any course" },
      { href: "/exams", label: "Exam countdown", hint: "Datesheet and revision plan" },
      { href: "/mock", label: "Mock exams", hint: "Timed papers with answers" },
      { href: "/flashcards", label: "Flashcards", hint: "Cards and quizzes" },
      { href: "/gpa", label: "GPA calculator", hint: "GPA, CGPA, final marks" },
      { href: "/saved", label: "Saved papers", hint: "Read offline" },
    ],
  },
  {
    title: "Campus",
    links: [
      { href: "/timetable", label: "Timetable", hint: "Classes and attendance" },
      { href: "/events", label: "Events", hint: "Competitions and talks" },
      { href: "/books", label: "Book exchange", hint: "Buy, sell, give away" },
      { href: "/faculty", label: "Faculty", hint: "Teacher emails" },
      { href: "/teams", label: "Team finder", hint: "Projects and hackathons" },
      { href: "/fast", label: "FAST at a glance", hint: "Campuses and history" },
    ],
  },
  {
    title: "Career",
    links: [
      { href: "/cv", label: "CV and internships", hint: "Build, review, apply" },
      { href: "/contests", label: "Contests", hint: "LeetCode, Codeforces" },
      { href: "/fyp", label: "FYP corner", hint: "Ideas and supervisors" },
      { href: "/compiler", label: "Compiler", hint: "C++ and Java" },
      { href: "/practice/leaderboard", label: "Leaderboard", hint: "Practice rankings" },
      { href: "/admissions", label: "How to apply", hint: "For freshers" },
    ],
  },
];

function isActive(path: string, href: string) {
  if (href === "/practice") return path === "/practice" || (path.startsWith("/practice/") && !path.startsWith("/practice/leaderboard"));
  return path === href || path.startsWith(`${href}/`);
}

/** Closes when the route changes, on outside click and on Escape. */
function usePopover(extra?: React.RefObject<HTMLDivElement | null>) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) {
    setLastPath(path);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      const t = e.target as Node;
      if (ref.current?.contains(t) || extra?.current?.contains(t)) return;
      setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open, extra]);
  return { open, setOpen, ref };
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`}>
      <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Badge({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span className="ml-1.5 rounded-full bg-[linear-gradient(135deg,var(--color-ultra),var(--color-ultra-2))] px-1.5 py-px text-[11px] font-bold leading-4 text-white tabular-nums">
      {n > 99 ? "99+" : n}
    </span>
  );
}

function ToolsMenu({ path }: { path: string }) {
  const { open, setOpen, ref } = usePopover();
  const active = TOOL_GROUPS.some((g) => g.links.some((l) => isActive(path, l.href))) || path === "/tools";
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={`nav-link flex items-center gap-1 ${active ? "nav-active" : ""}`}
      >
        Tools <Chevron open={open} />
      </button>
      {open && (
        <div className="palette-panel absolute left-1/2 top-10 z-50 w-[40rem] -translate-x-1/2 rounded-xl border border-rule bg-sheet p-4 shadow-[0_24px_60px_-24px_color-mix(in_srgb,var(--color-ink)_45%,transparent)]">
          <div className="grid grid-cols-3 gap-2">
            {TOOL_GROUPS.map((g) => (
              <div key={g.title}>
                <p className="px-3 pb-1 text-xs font-semibold text-ink-soft">{g.title}</p>
                {g.links.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={`block rounded-lg px-3 py-2 hover:bg-paper ${isActive(path, l.href) ? "bg-paper" : ""}`}
                  >
                    <span className="block text-sm font-semibold">{l.label}</span>
                    <span className="block text-xs text-ink-soft">{l.hint}</span>
                  </Link>
                ))}
              </div>
            ))}
          </div>
          <Link href="/tools" className="mt-2 block rounded-lg border-t border-rule px-3 pt-3 text-sm font-semibold text-ultra hover:underline">
            See all tools
          </Link>
        </div>
      )}
    </div>
  );
}

function AccountMenu({ name, isAdmin }: { name: string; isAdmin: boolean }) {
  const { open, setOpen, ref } = usePopover();
  const first = name.trim().split(/\s+/)[0] || "You";
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label="Account"
        className="grid size-9 place-items-center rounded-full bg-[linear-gradient(135deg,var(--color-ultra),var(--color-ultra-2))] font-display text-sm font-bold text-white"
      >
        {first[0]?.toUpperCase()}
      </button>
      {open && (
        <div className="palette-panel absolute right-0 top-11 z-50 w-56 overflow-hidden rounded-xl border border-rule bg-sheet text-sm shadow-[0_24px_60px_-24px_color-mix(in_srgb,var(--color-ink)_45%,transparent)]">
          <p className="truncate border-b border-rule px-4 py-3 font-semibold">{name || "Your account"}</p>
          <Link href="/profile" className="block px-4 py-2.5 hover:bg-paper">
            Profile and settings
          </Link>
          <Link href="/upload" className="block px-4 py-2.5 hover:bg-paper">
            Upload a file
          </Link>
          {isAdmin && (
            <Link href="/admin" className="block px-4 py-2.5 hover:bg-paper">
              Review queue
            </Link>
          )}
          <form action={signOut} className="border-t border-rule">
            <button className="w-full px-4 py-2.5 text-left text-ink-soft hover:bg-paper hover:text-ink">Sign out</button>
          </form>
        </div>
      )}
    </div>
  );
}

function MobileMenu({ path, dueSoon, signedIn, isAdmin }: { path: string; dueSoon: number; signedIn: boolean; isAdmin: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  const { open, setOpen, ref } = usePopover(panel);
  const [top, setTop] = useState(56);
  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = "hidden";
    setTop(ref.current?.closest("header")?.getBoundingClientRect().bottom ?? 56);
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open, ref]);
  return (
    <div ref={ref} className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={open ? "Close menu" : "Menu"}
        className="grid size-9 place-items-center rounded-lg border border-rule bg-sheet"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      {open && createPortal(
        <div ref={panel} style={{ top }} className="fixed inset-x-0 bottom-0 z-[45] overflow-y-auto border-t border-rule bg-sheet px-4 pb-24 pt-4 lg:hidden">
          <nav aria-label="Menu" className="mx-auto grid max-w-md gap-5">
            <div className="grid grid-cols-2 gap-2">
              {PRIMARY.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`flex items-center justify-between rounded-lg border px-3 py-3 font-semibold ${isActive(path, l.href) ? "border-ultra text-ultra" : "border-rule"}`}
                >
                  {l.label}
                  {l.href === "/tasks" && <Badge n={dueSoon} />}
                </Link>
              ))}
            </div>
            {TOOL_GROUPS.map((g) => (
              <div key={g.title}>
                <p className="mb-1 text-xs font-semibold text-ink-soft">{g.title}</p>
                <div className="grid grid-cols-2 gap-x-2">
                  {g.links.map((l) => (
                    <Link key={l.href} href={l.href} className={`rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-paper ${isActive(path, l.href) ? "text-ultra" : ""}`}>
                      {l.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            <div className="grid gap-2 border-t border-rule pt-4 text-sm">
              {signedIn ? (
                <>
                  <Link href="/profile" className="px-3 py-2 font-medium">Profile and settings</Link>
                  <Link href="/upload" className="px-3 py-2 font-medium">Upload a file</Link>
                  {isAdmin && <Link href="/admin" className="px-3 py-2 font-medium">Review queue</Link>}
                  <form action={signOut}>
                    <button className="px-3 py-2 text-ink-soft">Sign out</button>
                  </form>
                </>
              ) : (
                <Link href="/login" className="btn">Sign in</Link>
              )}
            </div>
          </nav>
        </div>,
        document.body,
      )}
    </div>
  );
}

export function SiteHeader({
  signedIn,
  name,
  isAdmin,
  dueSoon,
}: {
  signedIn: boolean;
  name: string;
  isAdmin: boolean;
  dueSoon: number;
}) {
  const path = usePathname() ?? "/";
  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-sheet/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-3 px-4">
        <Logo />
        <nav aria-label="Main" className="ml-6 hidden items-center gap-1 lg:flex">
          {PRIMARY.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(path, l.href) ? "page" : undefined}
              className={`nav-link flex items-center ${isActive(path, l.href) ? "nav-active" : ""}`}
            >
              {l.label}
              {l.href === "/tasks" && <Badge n={dueSoon} />}
            </Link>
          ))}
          <ToolsMenu path={path} />
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <SearchButton />
          {signedIn && <NotificationBell />}
          <ThemeToggle />
          {signedIn ? (
            <span className="hidden lg:block">
              <AccountMenu name={name} isAdmin={isAdmin} />
            </span>
          ) : (
            <Link href="/login" className="btn hidden h-9 px-4 py-0 text-sm lg:inline-flex">
              Sign in
            </Link>
          )}
          <MobileMenu path={path} dueSoon={dueSoon} signedIn={signedIn} isAdmin={isAdmin} />
        </div>
      </div>
    </header>
  );
}
