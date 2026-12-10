import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/figtree";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { AUTHOR_GITHUB, AUTHOR_LINKEDIN, isConfigured } from "@/lib/config";
import { countDueSoon } from "@/lib/data";
import { getSession } from "@/lib/supabase/server";
import "./globals.css";
import { CommandPalette } from "@/components/CommandPalette";
import { BottomNav, NavProgress, Spotlight } from "@/components/Effects";
import { SiteBackdrop } from "@/components/SiteBackdrop";
import { ExtensionRibbon } from "@/components/ExtensionRibbon";
import { SiteHeader } from "@/components/SiteHeader";
import { RegisterServiceWorker } from "@/components/OfflinePapers";

export const metadata: Metadata = {
  title: {
    default: "Sabaq: FAST notes, past papers and answers by course",
    template: "%s | Sabaq",
  },
  description:
    "Notes, past papers, a study assistant, assignment reminders with Google Classroom sync, and a team finder for FAST-NUCES BS CS, SE, AI, DS and Cyber Security students.",
  appleWebApp: { capable: true, title: "Sabaq", statusBarStyle: "black-translucent" },
  icons: { apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f1f4" },
    { media: "(prefers-color-scheme: dark)", color: "#0b080d" },
  ],
};

// Runs before the page paints, so a dark-mode reader never sees a white flash.
const THEME_SCRIPT = `try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const session = await getSession();
  const dueSoon = session ? await countDueSoon(session.userId) : 0;
  const year = new Date().getFullYear();

  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <SiteBackdrop />
        <NavProgress />
        <Spotlight />
        <CommandPalette />
        <RegisterServiceWorker />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-sheet focus:px-3 focus:py-2"
        >
          Skip to content
        </a>

        <ExtensionRibbon />

        {!isConfigured && (
          <p className="bg-hi px-4 py-2 text-center text-sm font-medium">
            Preview with sample files. Sign-in and uploads turn on once the
            database is connected.
          </p>
        )}

        <SiteHeader
          signedIn={Boolean(session)}
          name={session?.profile.full_name ?? ""}
          isAdmin={session?.profile.role === "admin"}
          dueSoon={dueSoon}
        />

        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-20">
          {children}
        </main>

        <footer className="border-t border-rule bg-sheet/80 backdrop-blur-md">
          <div className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-10 text-sm sm:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <div>
              <Logo />
              <p className="mt-3 max-w-xs text-ink-soft">Notes, past papers and tools for FAST-NUCES students.</p>
            </div>
            {[
              { title: "Study", links: [["/u/fast-nuces", "Courses"], ["/past-papers", "Past papers"], ["/practice", "Practice"], ["/mock", "Mock exams"], ["/flashcards", "Flashcards"]] },
              { title: "Tools", links: [["/tasks", "My work"], ["/exams", "Exam countdown"], ["/timetable", "Timetable"], ["/cv", "CV and internships"], ["/tools", "All tools"]] },
              { title: "Sabaq", links: [["/fast", "FAST at a glance"], ["/admissions", "How to apply"], ["/upload", "Upload a file"], ["/privacy", "Privacy"], ["/terms", "Terms"]] },
            ].map((col) => (
              <nav key={col.title} aria-label={col.title} className="grid content-start gap-2">
                <p className="font-semibold">{col.title}</p>
                {col.links.map(([href, label]) => (
                  <Link key={href} href={href} className="text-ink-soft hover:text-ink">
                    {label}
                  </Link>
                ))}
              </nav>
            ))}
          </div>
          <div className="border-t border-rule">
            <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-sm">
              <p className="text-ink-soft">
                © {year} Sabaq · Made by <span className="font-semibold text-ink">Muhammad Ahmad</span>
              </p>
              <div className="flex items-center gap-2">
                <a href={AUTHOR_LINKEDIN} rel="noopener noreferrer" target="_blank" className="btn h-9 px-3.5 py-0 text-sm">
                  Connect on LinkedIn
                </a>
                <a href={AUTHOR_GITHUB} rel="noopener noreferrer" target="_blank" className="btn btn-quiet h-9 px-3.5 py-0 text-sm">
                  GitHub
                </a>
              </div>
            </div>
          </div>
        </footer>
        <BottomNav />
      </body>
    </html>
  );
}
