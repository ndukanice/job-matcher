"use client";

import { useRef, useState } from "react";
import { scoreColor } from "../lib/score";

// Same shape as the schema in src/app/api/match/route.ts
type MatchResult = {
  score: number;
  summary: string;
  matchedSkills: string[];
  missingSkills: string[];
  cvSuggestions: string[];
  coverLetter: string;
  model: string;
};

export default function Home() {
  const [cv, setCv] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState<MatchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [jobUrl, setJobUrl] = useState("");
  const [fetchingUrl, setFetchingUrl] = useState(false);

  // Load a job posting from a link and put its text in the job box
  async function loadJobUrl() {
    if (!jobUrl.trim()) return;
    setFetchingUrl(true);
    setError(null);
    try {
      const response = await fetch("/api/job-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: jobUrl.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not load the link");
      setJobDescription(data.text);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the link");
    } finally {
      setFetchingUrl(false);
    }
  }
  const fileInput = useRef<HTMLInputElement>(null);

  async function copyLetter() {
    if (!result) return;
    await navigator.clipboard.writeText(result.coverLetter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Send the chosen PDF to /api/extract and put its text in the CV box
  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/extract", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Upload failed");

      setCv(data.text);
      setFileName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      event.target.value = ""; // allow re-uploading the same file
    }
  }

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

  const color = result ? scoreColor(result.score) : null;
  const textareaStyle =
    "rounded-xl border border-slate-300 bg-white p-3 font-normal text-slate-800 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-indigo-200";

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
      <h1 className="text-4xl font-bold tracking-tight text-slate-900">
        AI Job <span className="text-primary">Matcher</span>
      </h1>
      <p className="mt-2 text-slate-600">
        Upload or paste your CV, add a job description, and see how well you
        match.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-8 flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="cv" className="font-semibold">
              Your CV
            </label>
            <div className="flex items-center gap-3">
              {fileName && (
                <span className="text-sm text-slate-500">{fileName}</span>
              )}
              <input
                ref={fileInput}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={uploading}
                className="rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-sm font-medium text-primary transition-colors hover:bg-indigo-100 disabled:opacity-50"
              >
                {uploading ? "Reading file..." : "Upload PDF or Word"}
              </button>
            </div>
          </div>
          <textarea
            id="cv"
            value={cv}
            onChange={(e) => setCv(e.target.value)}
            rows={8}
            required
            placeholder="Upload a PDF or Word file above, or paste your CV text here..."
            className={textareaStyle}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="job" className="font-semibold">
            Job description
          </label>
          <div className="flex gap-2">
            <input
              type="url"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              aria-label="Job posting link"
              placeholder="Or paste a link to the job posting..."
              className={`${textareaStyle} min-w-0 flex-1`}
            />
            <button
              type="button"
              onClick={loadJobUrl}
              disabled={fetchingUrl || !jobUrl.trim()}
              className="rounded-full border border-indigo-200 bg-indigo-50 px-4 text-sm font-medium text-primary hover:bg-indigo-100 disabled:opacity-50"
            >
              {fetchingUrl ? "Loading..." : "Load"}
            </button>
          </div>
          <textarea
            id="job"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            rows={8}
            required
            placeholder="Paste the job description here..."
            className={textareaStyle}
          />
        </div>

        <button
          type="submit"
          disabled={loading || uploading}
          className="h-12 rounded-full bg-primary px-6 font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover disabled:opacity-60"
        >
          {loading ? "Analysing... (can take up to a minute)" : "Analyse match"}
        </button>
      </form>

      {error && (
        <p className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
          {error}
        </p>
      )}

      {result && color && (
        <section className="mt-8 flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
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
