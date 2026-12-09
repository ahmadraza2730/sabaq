import type { Metadata } from "next";
import Link from "next/link";
import { one } from "@/components/ErrorNote";
import { CAMPUS_INFO, listFaculty, type CampusCode } from "@/lib/faculty";
import { parseRollNumber } from "@/lib/fast";
import { getSession } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "FYP corner",
  description: "Final year project ideas, timeline, proposal checklist, supervisors by campus and teammates for FAST-NUCES students.",
};

const SLUG_TO_CODE: Record<string, CampusCode> = {
  islamabad: "isb",
  lahore: "lhr",
  karachi: "khi",
  peshawar: "pwr",
  "chiniot-faisalabad": "cfd",
  multan: "mtn",
};

// Original ideas, written for Sabaq. Each is scoped for two semesters and a team of three.
const IDEAS: { area: string; title: string; text: string; stack: string }[] = [
  { area: "AI and NLP", title: "Roman Urdu lecture summariser", text: "Turn a recorded lecture into Roman Urdu and English notes with key terms and likely exam questions.", stack: "Speech-to-text, LLM, React" },
  { area: "AI and NLP", title: "Course outline to study plan", text: "Read a course outline PDF and build a week-by-week plan with practice questions mapped to each topic.", stack: "PDF parsing, LLM, Next.js" },
  { area: "AI and NLP", title: "Urdu legal document helper", text: "Explain rent agreements and court notices in plain Urdu, highlighting deadlines and obligations.", stack: "OCR, LLM, retrieval" },
  { area: "Computer vision", title: "Smart attendance from a class photo", text: "Count and identify students from one photo, with a privacy-first design and teacher review.", stack: "Face recognition, Python, Flutter" },
  { area: "Computer vision", title: "Crop disease detector for farmers", text: "Photograph a leaf, get the likely disease and treatment in Urdu, working offline on cheap phones.", stack: "TFLite, Android" },
  { area: "Computer vision", title: "Road damage mapping", text: "Dashcam video finds potholes and plots them on a city map for maintenance teams.", stack: "YOLO, maps API" },
  { area: "Web and mobile", title: "Campus lost-and-found", text: "Post found items with photos; matching suggests owners and a handover point on campus.", stack: "Next.js, Postgres, image similarity" },
  { area: "Web and mobile", title: "Blood donor network", text: "Find nearby willing donors by blood group, with verified hospitals and donation reminders.", stack: "React Native, maps, SMS" },
  { area: "Web and mobile", title: "Tutor marketplace for school students", text: "Match FAST students who tutor with nearby school kids, with scheduling, payments and reviews.", stack: "Next.js, payments, scheduling" },
  { area: "Data science", title: "Load-shedding and solar planner", text: "Use outage history and bills to recommend the right solar and battery size for a home.", stack: "Python, forecasting, dashboard" },
  { area: "Data science", title: "Price tracker for groceries", text: "Track prices across online stores and predict the best week to buy staples.", stack: "Scraping, time series, web app" },
  { area: "Cyber security", title: "Phishing SMS detector", text: "Flag scam SMS and WhatsApp messages common in Pakistan, explaining why a message looks fake.", stack: "Text classification, Android" },
  { area: "Cyber security", title: "Small-business security audit kit", text: "Scan a shop's network and website and produce a plain-language report with fixes.", stack: "Nmap, Python, report generator" },
  { area: "Cyber security", title: "Secure exam proctoring", text: "Browser-based proctoring that detects tab switching and impersonation without storing video.", stack: "WebRTC, on-device ML" },
  { area: "IoT and embedded", title: "Smart water tank monitor", text: "Measure tank level, predict when it runs out and switch the pump automatically.", stack: "ESP32, ultrasonic sensor, app" },
  { area: "IoT and embedded", title: "Classroom air quality and comfort", text: "Sensors for CO2, heat and noise with alerts when a room needs airing.", stack: "Sensors, MQTT, dashboard" },
  { area: "Software engineering", title: "Automatic grader for programming labs", text: "Run student code against hidden tests in a sandbox and give instant feedback with plagiarism checks.", stack: "Docker, queues, web" },
  { area: "Software engineering", title: "Requirements to test cases", text: "Generate test cases from user stories and track which requirements are covered.", stack: "LLM, traceability, web" },
  { area: "Games and graphics", title: "Educational game for DSA", text: "Learn sorting, trees and graphs by playing puzzles that visualise each step.", stack: "Unity or Godot" },
  { area: "Games and graphics", title: "Pakistani heritage in VR", text: "Explore Mohenjo-daro or Lahore Fort in VR with narrated history.", stack: "Unity, VR headset" },
  { area: "FinTech", title: "Committee (BC) tracker", text: "Run rotating savings committees with reminders, payout order and a clear record for members.", stack: "Mobile app, payments" },
  { area: "FinTech", title: "Expense splitter for hostels", text: "Split mess bills and shared groceries with automatic monthly settlement.", stack: "Flutter, Firebase" },
];

const PROPOSAL = [
  "A clear problem: who has it, and how they deal with it today",
  "What you will build, and what is out of scope",
  "Similar existing work, and what yours does differently",
  "Modules split across the team, with an owner for each",
  "A timeline for FYP-I and FYP-II with a demo at each milestone",
  "Data, hardware or APIs you need, and how you will get them",
  "How you will test and evaluate it",
];

export default async function FypPage({ searchParams }: PageProps<"/fyp">) {
  const query = await searchParams;
  const session = await getSession();
  const roll = session?.profile.roll_number ? parseRollNumber(session.profile.roll_number) : null;
  const asked = one(query.campus);
  const campus: CampusCode =
    asked && asked in CAMPUS_INFO ? (asked as CampusCode) : (roll && SLUG_TO_CODE[roll.campus.slug]) || "isb";
  const area = one(query.area);

  const supervisors = listFaculty()
    .filter((p) => p.c === campus && (p.s === 1 || /^(Prof\.\s*)?Dr\.?\s/.test(p.n)) && p.l === 0)
    .filter((p) => /comput|software|artificial|data|cyber|electrical|engineering/i.test(p.d))
    .sort((a, b) => b.s - a.s || a.d.localeCompare(b.d) || a.n.localeCompare(b.n));
  const areas = [...new Set(IDEAS.map((i) => i.area))];
  const ideas = area ? IDEAS.filter((i) => i.area === area) : IDEAS;

  return (
    <div className="pt-10">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
        FYP <span className="ink-gradient">corner</span>
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">
        Your final year project, start to finish: when it happens, ideas to start from, what a proposal needs, who
        can supervise, and where to find teammates.
      </p>

      <section className="mt-10 grid gap-3 md:grid-cols-4">
        {[
          ["Semester 6", "Form a team of three and shortlist ideas. Talk to two or three possible supervisors."],
          ["Semester 7: FYP-I", "Proposal, requirements, design and a working prototype by the end of the semester."],
          ["Semester 8: FYP-II", "Build the full system, test it, write the report and prepare the final demo."],
          ["After", "Show it at SOFTEC, NaSCon or PROCOM, and put it on your CV and GitHub."],
        ].map(([title, text], i) => (
          <div key={title} className="sheet sheet-tight p-4 pl-6">
            <span className="font-display text-2xl font-extrabold text-margin">{i + 1}</span>
            <p className="mt-1 font-semibold">{title}</p>
            <p className="mt-1 text-sm text-ink-soft">{text}</p>
          </div>
        ))}
      </section>

      <section className="mt-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-3xl font-bold">Idea bank</h2>
          <Link href="/teams?kind=fyp" className="btn btn-quiet h-9 px-3 py-0 text-sm">
            Find FYP teammates
          </Link>
        </div>
        <p className="mt-1 max-w-2xl text-ink-soft">
          Starting points, each sized for a team of three over two semesters. Make one your own: pick a real user and
          talk to them before you write the proposal.
        </p>
        <nav aria-label="Idea areas" className="mt-4 flex flex-wrap gap-1.5 text-sm">
          <Link href={`/fyp?campus=${campus}`} scroll={false} className={`rounded border px-2.5 py-1 font-semibold ${!area ? "border-transparent bg-ink text-sheet" : "border-rule bg-sheet hover:border-ultra"}`}>
            All
          </Link>
          {areas.map((a) => (
            <Link
              key={a}
              href={`/fyp?campus=${campus}&area=${encodeURIComponent(a)}`}
              scroll={false}
              className={`rounded border px-2.5 py-1 font-semibold ${area === a ? "border-transparent bg-ink text-sheet" : "border-rule bg-sheet hover:border-ultra"}`}
            >
              {a}
            </Link>
          ))}
        </nav>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ideas.map((idea) => (
            <li key={idea.title} className="lift sheet sheet-tight relative flex flex-col p-4 pl-6">
              <span className="text-xs font-bold text-margin">{idea.area}</span>
              <span className="mt-1 font-display text-lg font-bold leading-snug">{idea.title}</span>
              <span className="mt-1 text-sm text-ink-soft">{idea.text}</span>
              <span className="mt-auto pt-3 text-xs text-ink-soft">{idea.stack}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14 grid gap-6 lg:grid-cols-[1fr_1.6fr]">
        <div className="sheet sheet-tight p-5 pl-7">
          <h2 className="font-display text-xl font-bold">What a strong proposal has</h2>
          <ol className="mt-3 grid list-decimal gap-2 pl-5 text-sm text-ink-soft">
            {PROPOSAL.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold">Possible supervisors</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Faculty with a PhD in computing and engineering departments, HEC approved PhD supervisors first. Read
            their research on the official profile before you write to them.
          </p>
          <nav aria-label="Campus" className="mt-3 flex flex-wrap gap-1.5 text-sm">
            {(Object.keys(CAMPUS_INFO) as CampusCode[]).map((c) => (
              <Link
                key={c}
                href={`/fyp?campus=${c}${area ? `&area=${encodeURIComponent(area)}` : ""}#supervisors`}
                scroll={false}
                className={`rounded border px-2.5 py-1 font-semibold ${campus === c ? "border-transparent bg-ink text-sheet" : "border-rule bg-sheet hover:border-ultra"}`}
              >
                {CAMPUS_INFO[c].name}
              </Link>
            ))}
          </nav>
          <ul id="supervisors" className="sheet mt-4 max-h-[32rem] overflow-y-auto">
            {supervisors.length === 0 && <li className="line text-ink-soft">No faculty with a PhD listed for this campus yet.</li>}
            {supervisors.map((p) => (
              <li key={`${p.d}:${p.n}`} className="line">
                <span className="in-margin text-[11px] font-semibold text-ink-soft">{p.s ? "HEC" : "PhD"}</span>
                <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span>
                    <span className="font-semibold">{p.n}</span>
                    <span className="block text-xs text-ink-soft">
                      {p.r}, {p.d}
                    </span>
                  </span>
                  <span className="flex gap-3 text-sm">
                    {p.p && (
                      <a href={p.p} target="_blank" rel="noopener noreferrer" className="ink-link font-semibold">
                        Research
                      </a>
                    )}
                    {p.e && (
                      <a href={`mailto:${p.e}?subject=${encodeURIComponent("FYP supervision request")}`} className="ink-link font-semibold text-ultra">
                        Email
                      </a>
                    )}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
