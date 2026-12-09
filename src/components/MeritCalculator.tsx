"use client";

import { useState } from "react";

// Weights from nu.edu.pk/Admissions/EligibilityCriteria (updated 10 Aug 2026).
const FAMILIES = {
  computing: {
    label: "Computing (CS, SE, AI, DS, Cyber Security)",
    test: 50,
    hssc: 40,
    ssc: 10,
    minSsc: 60,
    minHssc: 50,
  },
  engineering: {
    label: "Engineering (Electrical, Computer, Civil)",
    test: 33,
    hssc: 50,
    ssc: 17,
    minSsc: 60,
    minHssc: 60,
  },
  business: {
    label: "Business (BBA, Accounting & Finance, Business Analytics, FinTech)",
    test: 50,
    hssc: 40,
    ssc: 10,
    minSsc: 60,
    minHssc: 50,
  },
} as const;

type Family = keyof typeof FAMILIES;

function pct(obtained: string, total: string) {
  const o = Number(obtained);
  const t = Number(total);
  if (!Number.isFinite(o) || !Number.isFinite(t) || t <= 0 || o < 0 || o > t) return null;
  return (o / t) * 100;
}

function Field({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
}) {
  return (
    <label className="grid content-start gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <input
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^0-9.]/g, ""))}
        className="field py-2"
      />
      {hint && <span className="text-xs text-ink-soft">{hint}</span>}
    </label>
  );
}

export function MeritCalculator() {
  const [family, setFamily] = useState<Family>("computing");
  const [sscO, setSscO] = useState("980");
  const [sscT, setSscT] = useState("1200");
  const [hsscO, setHsscO] = useState("950");
  const [hsscT, setHsscT] = useState("1200");
  const [test, setTest] = useState("60");

  const f = FAMILIES[family];
  const ssc = pct(sscO, sscT);
  const hssc = pct(hsscO, hsscT);
  const t = Number(test);
  const testOk = Number.isFinite(t) && t >= 0 && t <= 100;
  const ready = ssc !== null && hssc !== null && testOk;
  const aggregate = ready ? (t * f.test + hssc * f.hssc + ssc * f.ssc) / 100 : null;
  const sscShort = ssc !== null && ssc < f.minSsc;
  const hsscShort = hssc !== null && hssc < f.minHssc;

  return (
    <div className="sheet sheet-tight grid gap-5 p-5 pl-7 lg:grid-cols-[1.4fr_1fr]">
      <div className="grid gap-4">
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Program you are applying to</span>
          <select value={family} onChange={(e) => setFamily(e.target.value as Family)} className="field py-2">
            {(Object.keys(FAMILIES) as Family[]).map((k) => (
              <option key={k} value={k}>
                {FAMILIES[k].label}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 items-start gap-3">
          <Field label="Matric (SSC) marks" value={sscO} onChange={setSscO} />
          <Field label="Out of" value={sscT} onChange={setSscT} />
          <Field
            label="FSc / ICS (HSSC) marks"
            value={hsscO}
            onChange={setHsscO}
            hint="Part I only is fine if Part II is not out yet."
          />
          <Field label="Out of" value={hsscT} onChange={setHsscT} />
        </div>
        <Field
          label="Admission test score, as a percentage"
          value={test}
          onChange={setTest}
          hint="NU test, SAT or NTS NAT: enter the percentage you scored or expect."
        />
      </div>

      <div className="flex flex-col justify-center rounded-xl border border-rule bg-[color-mix(in_srgb,var(--color-ultra)_6%,transparent)] p-5">
        <p className="text-sm text-ink-soft">Your aggregate</p>
        <p className="stat-number ink-gradient mt-1 text-6xl tabular-nums">
          {aggregate === null ? "–" : aggregate.toFixed(2)}
          <span className="text-2xl">%</span>
        </p>
        <dl className="mt-4 grid gap-1 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">Test × {f.test}%</dt>
            <dd className="tabular-nums">{testOk ? ((t * f.test) / 100).toFixed(2) : "–"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">HSSC {hssc !== null ? `${hssc.toFixed(1)}%` : ""} × {f.hssc}%</dt>
            <dd className="tabular-nums">{hssc !== null ? ((hssc * f.hssc) / 100).toFixed(2) : "–"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">SSC {ssc !== null ? `${ssc.toFixed(1)}%` : ""} × {f.ssc}%</dt>
            <dd className="tabular-nums">{ssc !== null ? ((ssc * f.ssc) / 100).toFixed(2) : "–"}</dd>
          </div>
        </dl>
        {(sscShort || hsscShort) && (
          <p role="alert" className="mt-4 rounded border border-margin/50 p-2.5 text-sm text-margin">
            {sscShort && <>Matric is below the {f.minSsc}% minimum for this program. </>}
            {hsscShort && <>HSSC is below the {f.minHssc}% minimum for this program.</>}
          </p>
        )}
        <p className="mt-4 text-xs text-ink-soft">
          FAST sets the cut-off each year after the test, separately for each campus and program, and does not
          publish it in advance. Use this to see which part of your aggregate to work on.
        </p>
      </div>
    </div>
  );
}
