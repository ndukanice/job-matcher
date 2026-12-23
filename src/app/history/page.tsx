import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { scoreColor } from "../../lib/score";
import { getSession } from "../../lib/supabase/server";
import { STATUSES } from "../../lib/types";
import { deleteAnalysis, updateStatus } from "./actions";
import { DeleteButton } from "./DeleteButton";

export const metadata: Metadata = { title: "History | AI Job Matcher" };

export default async function HistoryPage() {
  const { supabase, user } = await getSession();
  if (!supabase || !user) redirect("/login");

  const { data: analyses, error } = await supabase
    .from("analyses")
    .select("id, created_at, job_title, score, status")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Your history</h1>

      {error ? (
        <p className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
          Could not load your history. Please try again.
        </p>
      ) : analyses.length === 0 ? (
        <p className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
          Nothing saved yet. <Link href="/" className="font-medium text-primary underline">Analyse a job</Link>.
        </p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {analyses.map((a) => (
            <li key={a.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <Link href={`/history/${a.id}`} className="font-semibold text-primary hover:underline">
                    {a.job_title}
                  </Link>
                  <p className="text-sm text-slate-500">
                    {new Date(a.created_at).toLocaleDateString("en-GB", { dateStyle: "medium" })}
                  </p>
                </div>
                <span className={`text-xl font-bold ${scoreColor(a.score).text}`}>{a.score}%</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <form action={updateStatus} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={a.id} />
                  {/* key: show the new value after React resets the form */}
                  <select key={a.status} name="status" defaultValue={a.status} aria-label={`Status of ${a.job_title}`} className="rounded-lg border border-slate-300 bg-white p-1.5 text-sm capitalize">
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <button className="text-sm font-medium text-primary hover:underline">Update</button>
                </form>
                <form action={deleteAnalysis}>
                  <input type="hidden" name="id" value={a.id} />
                  <DeleteButton />
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
