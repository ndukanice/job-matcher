"use client";

import { useState } from "react";

// Same shape as the schema in src/app/api/match/route.ts
type MatchResult = {
  score: number;
  summary: string;
  matchedSkills: string[];
  missingSkills: string[];
  cvSuggestions: string[];
  model: string;
};

export default function Home() {
  const [cv, setCv] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState<MatchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.SubmitEvent) {
    event.preventDefault(); // stop the browser from reloading the page
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cv, jobDescription }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Something went wrong");
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">
        AI Job Matcher
      </h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Paste your CV and a job description to see how well you match.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-6">
        <label className="flex flex-col gap-2 font-medium">
          Your CV
          <textarea
            value={cv}
            onChange={(e) => setCv(e.target.value)}
            rows={8}
            required
            placeholder="Paste your CV text here..."
            className="rounded-lg border border-zinc-300 bg-transparent p-3 font-normal dark:border-zinc-700"
          />
        </label>

        <label className="flex flex-col gap-2 font-medium">
          Job description
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            rows={8}
            required
            placeholder="Paste the job description here..."
            className="rounded-lg border border-zinc-300 bg-transparent p-3 font-normal dark:border-zinc-700"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="h-12 rounded-full bg-foreground px-6 font-medium text-background transition-opacity hover:opacity-80 disabled:opacity-50"
        >
          {loading ? "Analysing... (can take up to a minute)" : "Analyse match"}
        </button>
      </form>

      {error && (
        <p className="mt-6 rounded-lg border border-red-300 bg-red-50 p-4 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          {error}
        </p>
      )}

      {result && (
        <section className="mt-10 flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-zinc-300 text-3xl font-semibold dark:border-zinc-700">
              {result.score}
            </div>
            <p className="flex-1 text-zinc-700 dark:text-zinc-300">
              {result.summary}
            </p>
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
            <ul className="list-disc space-y-2 pl-5">
              {result.cvSuggestions.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>

          <p className="text-sm text-zinc-500">Analysed by {result.model}</p>
        </section>
      )}
    </main>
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
      ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200"
      : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200";

  return (
    <div>
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      <div className="flex flex-wrap gap-2">
        {skills.length === 0 && <span className="text-zinc-500">None</span>}
        {skills.map((skill) => (
          <span key={skill} className={`rounded-full px-3 py-1 text-sm ${pill}`}>
            {skill}
          </span>
        ))}
      </div>
    </div>
  );
}
