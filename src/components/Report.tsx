"use client";

import { useState } from "react";
import { scoreColor } from "../lib/score";
import type { MatchResult } from "../lib/types";

export function Report({ result }: { result: MatchResult }) {
  const [copied, setCopied] = useState(false);
  const color = scoreColor(result.score);

  async function copyLetter() {
    await navigator.clipboard.writeText(result.coverLetter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        {/* Circular progress: a conic-gradient fills the ring up to the score */}
        <div
          className="flex h-32 w-32 shrink-0 items-center justify-center rounded-full"
          style={{
            background: `conic-gradient(${color.ring} ${result.score * 3.6}deg, #e2e8f0 0deg)`,
          }}
        >
          <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white">
            <span className={`text-3xl font-bold ${color.text}`}>
              {result.score}%
            </span>
            <span className="text-xs font-medium text-slate-500">
              match
            </span>
          </div>
        </div>
        <p className="text-slate-700">{result.summary}</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <SkillList
          title="Matched skills"
          skills={result.matchedSkills}
          color="green"
        />
        <SkillList
          title="Missing skills"
          skills={result.missingSkills}
          color="red"
        />
      </div>

      <div>
        <h2 className="mb-2 text-lg font-semibold">CV suggestions</h2>
        <ul className="list-disc space-y-2 pl-5 text-slate-700">
          {result.cvSuggestions.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Cover letter draft</h2>
          <button
            type="button"
            onClick={copyLetter}
            className="rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1 text-sm font-medium text-primary hover:bg-indigo-100"
          >
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
        <p className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-slate-700">
          {result.coverLetter}
        </p>
      </div>

      <p className="text-sm text-slate-400">Analysed by {result.model}</p>
    </section>
  );
}

// A small reusable component: a titled list of skill "pills"
function SkillList({
  title,
  skills,
  color,
}: {
  title: string;
  skills: string[];
  color: "green" | "red";
}) {
  const pill =
    color === "green"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : "bg-rose-50 text-rose-700 border-rose-200";

  return (
    <div>
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      <div className="flex flex-wrap gap-2">
        {skills.length === 0 && <span className="text-slate-400">None</span>}
        {skills.map((skill) => (
          <span
            key={skill}
            className={`rounded-full border px-3 py-1 text-sm ${pill}`}
          >
            {skill}
          </span>
        ))}
      </div>
    </div>
  );
}
