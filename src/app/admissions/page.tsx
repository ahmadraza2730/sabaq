import type { Metadata } from "next";
import Link from "next/link";
import { MeritCalculator } from "@/components/MeritCalculator";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = {
  title: "How to get into FAST-NUCES: admissions guide for freshers",
  description:
    "FAST-NUCES undergraduate admissions in one place: eligibility, merit formula with a calculator, admission test pattern, programs by campus, fees, scholarships and the steps to apply.",
};

const CHECKED = "10 December 2026";

const CAMPUSES = ["Chiniot-Faisalabad", "Islamabad", "Karachi", "Lahore", "Multan", "Peshawar"] as const;

// nu.edu.pk/Degree-Programs, columns in the order above.
const PROGRAMS: { name: string; family: string; at: string }[] = [
  { name: "BS Computer Science", family: "Computing", at: "YYYYYY" },
  { name: "BS Software Engineering", family: "Computing", at: "YYYYYY" },
  { name: "BS Artificial Intelligence", family: "Computing", at: "YYYYYY" },
  { name: "BS Data Science", family: "Computing", at: "-YYY--" },
  { name: "BS Cyber Security", family: "Computing", at: "-YYY--" },
  { name: "BS Electrical Engineering", family: "Engineering", at: "YYYY--" },
  { name: "BS Computer Engineering", family: "Engineering", at: "YYYY-Y" },
  { name: "BS Civil Engineering", family: "Engineering", at: "---Y--" },
  { name: "BBA", family: "Business", at: "YY-Y--" },
  { name: "BS Accounting and Finance", family: "Business", at: "-Y-Y--" },
  { name: "BS Business Analytics", family: "Business", at: "YYYYY-" },
  { name: "BS Financial Technology", family: "Business", at: "YYYY--" },
];

const ELIGIBILITY = [
  {
    family: "Computing",
    programs: "CS, SE, AI, Data Science, Cyber Security",
    ssc: "60%",
    hssc: "50%",
    subjects:
      "Mathematics at HSSC level. Pre-medical students who passed additional maths, or are waiting for that result, can apply.",
    tests: "NU admission test, SAT, or NTS NAT-IE / NAT-ICS",
    weights: [50, 40, 10],
  },
  {
    family: "Engineering",
    programs: "Electrical, Computer, Civil Engineering",
    ssc: "60%",
    hssc: "60%",
    subjects: "Pre-Engineering (Physics, Chemistry, Maths) or ICS (Computer Science, Maths, Physics)",
    tests: "NU admission test, SAT, or NTS NAT-IE",
    weights: [33, 50, 17],
  },
  {
    family: "Business",
    programs: "BBA, Accounting and Finance, Business Analytics, FinTech",
    ssc: "60%",
    hssc: "50%",
    subjects: "Any HSSC group",
    tests: "NU admission test, SAT, or NTS NAT-IE / ICS / ICOM / IGS",
    weights: [50, 40, 10],
  },
];

const STEPS = [
  {
    title: "Check you are eligible",
    text: "At least 60% in Matric and 50% in FSc or ICS for computing (60% for engineering). You can apply while waiting for your HSSC Part II result; Part I marks are used until it arrives.",
  },
  {
    title: "Choose your program, campus and test",
    text: "Pick one test: the NU admission test, SAT, or an NTS NAT. Tests NTS runs for other specific universities are not accepted.",
  },
  {
    title: "Apply online",
    text: "Fill the form at admissions.nu.edu.pk. Applications by post or by hand are not accepted. Note your Application Reference Number (ARN), and check everything before paying, because changes later cost a processing charge.",
  },
  {
    title: "Pay the application fee and print your admit card",
    text: "Rs 3,000, non-refundable, at the designated bank or through KuickPay. The admit card with your test roll number is generated after payment.",
  },
  {
    title: "Sit the test",
    text: "The NU test is held at every campus. Bring only your admit card; latecomers are not allowed in. There is negative marking and calculators are not allowed.",
  },
  {
    title: "Check the merit list",
    text: "Selected candidates get an SMS and an email, and the result is on admissions.nu.edu.pk. Later lists follow as seats open up.",
  },
  {
    title: "Complete admission and pay the first semester fee",
    text: "Documents are checked at admission. Any wrong information, or failing an exam whose result was pending, cancels the admission.",
  },
];

const SCHEDULE_2026 = [
  ["Applications open", "20 May – 30 June"],
  ["Admission tests", "29 June – 10 July"],
  ["Merit list", "22 July"],
  ["Admission formalities", "27 July – 13 August"],
  ["Classes start", "17 August"],
];

const TEST_ROWS: [string, string, string][] = [
  ["Advanced Maths", "50%", "–"],
  ["Basic Maths", "20%", "50%"],
  ["Analytical skills and IQ", "20%", "25%"],
  ["English", "10%", "10%"],
  ["Essay writing", "–", "15%"],
];

const REVISE = [
  {
    title: "Advanced maths",
    text: "FSc Part I and II maths: functions and graphs, limits, differentiation and integration, analytic geometry (lines, circles, conics), vectors, matrices and determinants, sequences and series, permutations and combinations, trigonometry, quadratic equations.",
  },
  {
    title: "Basic maths",
    text: "Fast arithmetic without a calculator: fractions, percentages, ratios, averages, simple algebra, speed–time–work and word problems.",
  },
  {
    title: "Analytical skills and IQ",
    text: "Number and letter series, patterns, seating and ordering puzzles, syllogisms, data sufficiency and reading simple charts.",
  },
  {
    title: "English",
    text: "Grammar and sentence correction, vocabulary (synonyms, antonyms, analogies) and short reading comprehension.",
  },
];

const SCHOLARSHIPS = [
  ["Merit scholarship", "Full tuition for the top three in each examination board, and the top three on each campus's NU merit list. Kept while your semester GPA stays at 3.0 or above."],
  ["Need-based aid and interest-free loans", "For bright students who cannot afford the fee. Loans are repaid starting three months after graduation or on getting a job."],
  ["PEEF and Punjab Honhaar", "For talented, deserving students from Punjab, ICT, AJK, Gilgit-Baltistan and the former FATA."],
  ["Sindh Endowment, Balochistan BEEF, PM ICT Scholarship (Ignite)", "Provincial and national need-cum-merit schemes; Sindh's covers full tuition."],
  ["OSAF, FANA and Ihsan Trust", "Help from FAST alumni and trusts for students who cannot pay the full fee."],
];

const CONTACTS = [
  ["Islamabad", "admissions.isb@nu.edu.pk", "(051) 111-128-128"],
  ["Lahore", "admissions.lhr@nu.edu.pk", "(042) 111-128-128"],
  ["Karachi", "admissions.khi@nu.edu.pk", "(021) 111-128-128"],
  ["Peshawar", "admissions.pwr@nu.edu.pk", "(091) 111-128-128"],
  ["Chiniot-Faisalabad", "admissions.cfd@nu.edu.pk", "(041) 111-128-128"],
  ["Multan", "admissions.mtn@nu.edu.pk", "(061) 111-128-128"],
];

const QUICK = [
  ["Does FAST accept ECAT or MDCAT?", "They are not on FAST's list. The accepted tests are the NU admission test, SAT (institution code 4575) and NTS NAT."],
  ["Is there an interview for BS?", "No. Merit is the test plus your Matric and HSSC marks."],
  ["Is there a spring intake for BS?", "The official schedule lists one BS intake a year, in the fall. Ask your campus admissions office about any spring openings."],
  ["Which campuses have hostels?", "Chiniot-Faisalabad, Multan and Peshawar. Transport runs at every campus."],
  ["Can I pay in installments?", "Possibly, if the campus administration approves it."],
  ["Can I change campus later?", "Yes, subject to merit, seat availability and approval (Rs 5,000 transfer fee)."],
  ["Transferring from another university?", "Apply like any other applicant; up to half your credits can transfer after admission (HEC rule)."],
  ["Documents won't upload?", "Use JPG or JPEG under 1 MB, or write to admissions@nu.edu.pk."],
];

const SECTIONS = [
  ["steps", "Steps"],
  ["eligibility", "Eligibility"],
  ["calculator", "Merit calculator"],
  ["test", "Admission test"],
  ["programs", "Programs by campus"],
  ["fees", "Fees"],
  ["scholarships", "Scholarships"],
  ["faq", "Quick answers"],
] as const;

export default function AdmissionsPage() {
  return (
    <div className="pt-10">
      <section className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <div>
          <p className="font-display text-sm font-bold text-margin">For freshers</p>
          <h1 className="mt-2 font-display text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-6xl">
            How to get into <span className="ink-gradient">FAST</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg text-ink-soft">
            Everything for BS admission at FAST-NUCES in one place: who can apply, how merit is worked out, what
            the test asks, what it costs, and the help you can get to pay for it.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <a href="https://admissions.nu.edu.pk" target="_blank" rel="noopener noreferrer" className="btn">
              Open the admissions portal
            </a>
            <a href="#calculator" className="btn btn-quiet">
              Work out your aggregate
            </a>
          </div>
        </div>
        <aside className="sheet sheet-tight p-5 pl-7">
          <h2 className="font-display text-lg font-bold">When to apply</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Dates for Fall 2027 are not out yet. Last year&apos;s cycle ran like this, so plan around late May to
            June:
          </p>
          <dl className="mt-3 grid gap-1.5 text-sm">
            {SCHEDULE_2026.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-rule pb-1.5 last:border-0">
                <dt className="text-ink-soft">{k}</dt>
                <dd className="font-semibold tabular-nums">{v} 2026</dd>
              </div>
            ))}
          </dl>
          <a
            href="https://nu.edu.pk/Admissions/Schedule"
            target="_blank"
            rel="noopener noreferrer"
            className="ink-link mt-3 inline-block text-sm font-semibold"
          >
            Check the official schedule
          </a>
        </aside>
      </section>

      <nav aria-label="On this page" className="sticky top-14 z-30 -mx-4 mt-10 overflow-x-auto border-y border-rule bg-sheet/85 px-4 py-2 backdrop-blur-md">
        <ul className="flex gap-1.5 whitespace-nowrap text-sm">
          {SECTIONS.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="rounded px-2.5 py-1 font-semibold hover:bg-paper hover:text-ultra">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <section id="steps" className="mt-12 scroll-mt-32">
        <h2 className="font-display text-3xl font-bold">From form to first class</h2>
        <Reveal as="ol" className="mt-6 grid gap-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="sheet sheet-tight grid gap-1 p-4 pl-7 sm:grid-cols-[3rem_1fr] sm:gap-4">
              <span className="font-display text-3xl font-extrabold text-margin tabular-nums">{i + 1}</span>
              <span>
                <span className="block font-display text-lg font-bold">{s.title}</span>
                <span className="mt-1 block text-ink-soft">{s.text}</span>
              </span>
            </li>
          ))}
        </Reveal>
      </section>

      <section id="eligibility" className="mt-16 scroll-mt-32">
        <h2 className="font-display text-3xl font-bold">Who can apply</h2>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Minimum marks, required subjects and how merit is weighted, by program family.
        </p>
        <div className="mt-6 grid gap-3 lg:grid-cols-3">
          {ELIGIBILITY.map((e) => (
            <article key={e.family} className="sheet sheet-tight flex flex-col p-5 pl-7">
              <h3 className="font-display text-xl font-bold">{e.family}</h3>
              <p className="text-sm text-ink-soft">{e.programs}</p>
              <dl className="mt-4 grid gap-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-soft">Matric (SSC) at least</dt>
                  <dd className="font-semibold">{e.ssc}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-soft">FSc / ICS (HSSC) at least</dt>
                  <dd className="font-semibold">{e.hssc}</dd>
                </div>
                <div>
                  <dt className="text-ink-soft">Subjects</dt>
                  <dd>{e.subjects}</dd>
                </div>
                <div>
                  <dt className="text-ink-soft">Tests accepted (pick one)</dt>
                  <dd>{e.tests}</dd>
                </div>
              </dl>
              <div className="mt-auto pt-5">
                <p className="text-sm text-ink-soft">Merit</p>
                <div className="mt-1.5 flex h-8 overflow-hidden rounded text-[11px] font-bold text-white">
                  <span style={{ width: `${e.weights[0]}%` }} className="grid place-items-center bg-ultra">
                    Test {e.weights[0]}%
                  </span>
                  <span style={{ width: `${e.weights[1]}%` }} className="grid place-items-center bg-ultra-2">
                    HSSC {e.weights[1]}%
                  </span>
                  <span style={{ width: `${e.weights[2]}%` }} className="grid place-items-center bg-ink text-sheet">
                    {e.weights[2]}%
                  </span>
                </div>
                <p className="mt-1 text-right text-[11px] text-ink-soft">last part: Matric</p>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-4 max-w-3xl text-sm text-ink-soft">
          HSSC marks are taken from Part I and II, or Part I alone if Part II is not out when the merit list is
          made. A- and O-level students use the percentage on their IBCC equivalence certificate.
        </p>
      </section>

      <section id="calculator" className="mt-16 scroll-mt-32">
        <h2 className="font-display text-3xl font-bold">Merit calculator</h2>
        <p className="mb-6 mt-2 max-w-2xl text-ink-soft">
          Put in your marks and an expected test score. It uses FAST&apos;s published weights for each program.
        </p>
        <MeritCalculator />
      </section>

      <section id="test" className="mt-16 scroll-mt-32">
        <h2 className="font-display text-3xl font-bold">The NU admission test</h2>
        <p className="mt-2 max-w-2xl text-ink-soft">
          What each section counts for. There is negative marking and calculators are not allowed.
        </p>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <div className="sheet overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-rule text-left">
                  <th className="py-3 pl-8 pr-3 font-semibold">Section</th>
                  <th className="px-3 py-3 font-semibold">BS CS and engineering</th>
                  <th className="px-3 py-3 font-semibold">BBA and business BS</th>
                </tr>
              </thead>
              <tbody>
                {TEST_ROWS.map(([s, cs, bba]) => (
                  <tr key={s} className="border-b border-rule last:border-0">
                    <td className="py-2.5 pl-8 pr-3">{s}</td>
                    <td className="px-3 py-2.5 font-semibold tabular-nums">{cs}</td>
                    <td className="px-3 py-2.5 tabular-nums">{bba}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <h3 className="font-display text-lg font-bold">What to revise</h3>
            <p className="text-sm text-ink-soft">Sabaq&apos;s suggestions for each section, based on the FSc syllabus.</p>
            <ul className="mt-3 grid gap-3 text-sm">
              {REVISE.map((r) => (
                <li key={r.title}>
                  <span className="font-semibold">{r.title}.</span> <span className="text-ink-soft">{r.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-6 rounded border border-rule bg-sheet/80 p-4 text-sm">
          <span className="font-semibold">On test day:</span>{" "}
          <span className="text-ink-soft">
            advanced maths is half of the computing paper, so it decides most results. Wrong answers cost marks,
            so skip a question you cannot narrow down to two choices. Each section is timed on its own, and time you
            save in one does not carry over to the next.
          </span>
        </div>
      </section>

      <section id="programs" className="mt-16 scroll-mt-32">
        <h2 className="font-display text-3xl font-bold">Which campus offers what</h2>
        <div className="sheet mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-rule text-left">
                <th className="py-3 pl-8 pr-3 font-semibold">Program</th>
                {CAMPUSES.map((c) => (
                  <th key={c} className="px-2 py-3 text-center font-semibold">
                    {c === "Chiniot-Faisalabad" ? "Chiniot-Fsd" : c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PROGRAMS.map((p) => (
                <tr key={p.name} className="border-b border-rule last:border-0">
                  <td className="py-2.5 pl-8 pr-3">
                    {p.name} <span className="text-xs text-ink-soft">{p.family}</span>
                  </td>
                  {CAMPUSES.map((c, i) => (
                    <td key={c} className="px-2 py-2.5 text-center">
                      {p.at[i] === "Y" ? (
                        <span className="font-bold text-ultra" aria-label={`Offered at ${c}`}>
                          ●
                        </span>
                      ) : (
                        <span className="text-rule" aria-label={`Not offered at ${c}`}>
                          –
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="fees" className="mt-16 scroll-mt-32">
        <h2 className="font-display text-3xl font-bold">What it costs</h2>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Fees for 2026-27. FAST charges by credit hour, so each semester&apos;s fee depends on how many you take.
        </p>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <dl className="sheet sheet-tight grid gap-3 p-5 pl-7 text-sm">
            {[
              ["Application fee", "Rs 3,000, non-refundable"],
              ["Tuition", "Rs 12,000 per credit hour"],
              ["Admission fee", "Rs 30,000, paid once"],
              ["Security deposit", "Rs 20,000, refunded when you graduate"],
              ["Student activities fund", "Rs 2,500 per semester"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-rule pb-2 last:border-0">
                <dt className="text-ink-soft">{k}</dt>
                <dd className="text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="sheet sheet-tight p-5 pl-7 text-sm">
            <h3 className="font-display text-lg font-bold">Worked example</h3>
            <p className="mt-1 text-ink-soft">FAST&apos;s own example of a 15 credit hour semester:</p>
            <dl className="mt-3 grid gap-1.5 tabular-nums">
              {[
                ["Tuition, 15 × Rs 12,000", "Rs 180,000"],
                ["Student activities fund", "Rs 2,500"],
                ["Each semester", "Rs 182,500"],
                ["First semester, plus admission fee and deposit", "Rs 232,500"],
              ].map(([k, v], i) => (
                <div key={k} className={`flex justify-between gap-4 ${i >= 2 ? "font-semibold" : ""}`}>
                  <dt className={i >= 2 ? "" : "text-ink-soft"}>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-ink-soft">
              Tuition refunds after classes start: full refund up to day 10, 80% to day 15, 60% to day 20, 50% to
              day 30, none after that. The admission fee is never refunded.
            </p>
          </div>
        </div>
      </section>

      <section id="scholarships" className="mt-16 scroll-mt-32">
        <h2 className="font-display text-3xl font-bold">Help paying for it</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {SCHOLARSHIPS.map(([title, text]) => (
            <li key={title} className="lift sheet sheet-tight p-4 pl-6">
              <span className="block font-display font-bold">{title}</span>
              <span className="mt-1 block text-sm text-ink-soft">{text}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-ink-soft">
          Community scholarships (Memon, Bohra, Aga Khan Foundation and others) are also accepted.{" "}
          <a href="https://nu.edu.pk/Admissions/Scholarship" target="_blank" rel="noopener noreferrer" className="ink-link font-semibold text-ink">
            Full scholarship rules
          </a>
        </p>
      </section>

      <section id="faq" className="mt-16 scroll-mt-32">
        <h2 className="font-display text-3xl font-bold">Quick answers</h2>
        <div className="mt-6 grid gap-2">
          {QUICK.map(([q, a]) => (
            <details key={q} className="group sheet sheet-tight">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 pl-7 font-semibold [&::-webkit-details-marker]:hidden">
                {q}
                <span className="text-ink-soft transition-transform group-open:rotate-90">›</span>
              </summary>
              <p className="px-4 pb-4 pl-7 text-ink-soft">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-16 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <h2 className="font-display text-2xl font-bold">Admissions offices</h2>
          <p className="mt-1 text-sm text-ink-soft">Monday to Friday, 8 am to 4 pm. Main office: admissions@nu.edu.pk</p>
          <ul className="sheet mt-4">
            {CONTACTS.map(([campus, email, phone]) => (
              <li key={campus} className="line">
                <span className="in-margin text-sm font-semibold">{campus}</span>
                <span className="flex flex-wrap justify-between gap-x-4">
                  <a href={`mailto:${email}`} className="font-medium text-ultra hover:underline">
                    {email}
                  </a>
                  <span className="tabular-nums text-ink-soft">{phone}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="text-sm text-ink-soft">
          <h2 className="font-display text-2xl font-bold text-ink">Once you are in</h2>
          <p className="mt-2">
            Sabaq has your whole roadmap waiting: notes and past papers for every first-semester course, a C++
            compiler for Programming Fundamentals practice, and the faculty directory.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/u/fast-nuces#semester-1" className="btn btn-quiet h-9 px-3 py-0">
              Semester 1 courses
            </Link>
            <Link href="/practice" className="btn btn-quiet h-9 px-3 py-0">
              PF practice
            </Link>
            <Link href="/faculty" className="btn btn-quiet h-9 px-3 py-0">
              Faculty
            </Link>
          </div>
          <p className="mt-6">
            Taken from FAST&apos;s official pages on {CHECKED}:{" "}
            {[
              ["eligibility", "https://nu.edu.pk/Admissions/EligibilityCriteria"],
              ["schedule", "https://nu.edu.pk/Admissions/Schedule"],
              ["test pattern", "https://nu.edu.pk/Admissions/TestPattern"],
              ["fees", "https://nu.edu.pk/Admissions/FeeStructure"],
              ["programs", "https://nu.edu.pk/Degree-Programs"],
              ["FAQ", "https://nu.edu.pk/Admissions/FAQ"],
            ].map(([label, href], i) => (
              <span key={href}>
                {i > 0 && ", "}
                <a href={href} target="_blank" rel="noopener noreferrer" className="ink-link font-semibold text-ink">
                  {label}
                </a>
              </span>
            ))}
            . Rules can change each year, so confirm on nu.edu.pk before you apply.
          </p>
        </div>
      </section>
    </div>
  );
}
