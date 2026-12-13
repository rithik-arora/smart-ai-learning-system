import React, { useEffect, useMemo, useState } from "react";
import { computeATSScore } from "../Utils/atsScore";

function Bar({ label, value }) {
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm">
        <span className="text-white/85">{label}</span>
        <span className="font-semibold text-emerald-400">{value}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10 sm:h-3">
        <div
          className="h-full rounded-full bg-emerald-400 transition-all duration-700"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

export default function ATSScoreCard({ answers }) {
  const result = useMemo(() => computeATSScore(answers), [answers]);
  const [animated, setAnimated] = useState(0);

  useEffect(() => {
    const t = window.setTimeout(() => setAnimated(result.overall), 80);
    return () => window.clearTimeout(t);
  }, [result.overall]);

  return (
    <div className="coding-card p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-white sm:text-lg">
            ATS Resume Compatibility Score
          </h3>
          <p className="coding-muted mt-1 text-sm">
            {result.label}
          </p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-extrabold leading-none text-purple-300 sm:text-4xl">
            {result.overall}%
          </div>
        </div>
      </div>

      <div className="mt-5">
        <div className="h-3 overflow-hidden rounded-full bg-white/10 sm:h-4">
          <div
            className="h-full rounded-full bg-linear-to-r from-purple-500 to-emerald-400 transition-all duration-700"
            style={{ width: `${animated}%` }}
          />
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <Bar label="Keyword Match Score" value={result.breakdown.keywordMatchScore} />
        <Bar label="Clarity Score" value={result.breakdown.clarityScore} />
        <Bar label="Structure Score" value={result.breakdown.structureScore} />
      </div>

      <div className="coding-surface mt-6 p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] coding-muted">
          Improvement Suggestions
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-white/85">
          {result.suggestions.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
