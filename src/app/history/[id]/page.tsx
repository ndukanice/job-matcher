import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Report } from "../../../components/Report";
import { getSession } from "../../../lib/supabase/server";
import type { MatchResult } from "../../../lib/types";

export default async function AnalysisPage({ params }: PageProps<"/history/[id]">) {
  const { supabase, user } = await getSession();
  if (!supabase || !user) redirect("/login");
  const { id } = await params;

  // Policies hide other users' rows, so theirs look the same as missing ones
  const { data } = await supabase
    .from("analyses")
    .select("job_title, job_description, result")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-12">
      <Link href="/history" className="text-sm font-medium text-primary hover:underline">
        Back to history
      </Link>
      <h1 className="text-2xl font-bold text-slate-900">{data.job_title}</h1>
      <Report result={data.result as MatchResult} />
      <details className="rounded-2xl border border-slate-200 bg-white p-4">
        <summary className="cursor-pointer font-semibold">Job description</summary>
        <p className="mt-3 whitespace-pre-wrap text-slate-700">{data.job_description}</p>
      </details>
    </main>
  );
}
