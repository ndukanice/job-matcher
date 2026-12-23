"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Report } from "../components/Report";
import type { MatchResult, SaveStatus } from "../lib/types";

export default function Home() {
  const [cv, setCv] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState<(MatchResult & { saveStatus: SaveStatus }) | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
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
      // Sent by the Vercel firewall rule (see README), so the body is not our JSON
      if (response.status === 429) {
        throw new Error("You have run several analyses in a short time. Please wait 10 minutes and try again.");
      }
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

      {result && (
        <div className="mt-8 flex flex-col gap-3">
          <SaveNotice status={result.saveStatus} />
          <Report result={result} />
        </div>
      )}
    </main>
  );
}

// Say whether this result ended up in the user's history
function SaveNotice({ status }: { status: SaveStatus }) {
  if (status === "off") return null;
  return (
    <p className="rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-600">
      {status === "saved" && (
        <>
          Saved to your <Link href="/history" className="font-medium text-primary underline">history</Link>.
        </>
      )}
      {status === "signed-out" && (
        <>
          <Link href="/login" className="font-medium text-primary underline">Sign in</Link> before
          analysing to save results to your history.
        </>
      )}
      {status === "failed" && "This result could not be saved to your history."}
    </p>
  );
}
