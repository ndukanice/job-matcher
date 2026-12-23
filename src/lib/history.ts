import { getSession } from "./supabase/server";
import type { MatchResult, SaveStatus } from "./types";

// The name shown in the history list: the title the AI found, or else the first
// line of the job description (which can be menu text on pages loaded by link)
export function jobTitle(jobDescription: string, found = "") {
  const line = found.trim() || jobDescription.trim().split("\n")[0]?.trim() || "Untitled job";
  return line.length > 80 ? `${line.slice(0, 79)}…` : line;
}

// Save an analysis for the signed-in user. Never throws: the user should still
// get their result if the database is down. The CV itself is not stored.
export async function saveAnalysis(
  jobDescription: string,
  result: MatchResult,
): Promise<SaveStatus> {
  try {
    const { supabase, user } = await getSession();
    if (!supabase) return "off";
    if (!user) return "signed-out";

    const { error } = await supabase
      .from("analyses")
      .insert({
        user_id: user.id,
        job_title: jobTitle(jobDescription, result.jobTitle),
        job_description: jobDescription,
        score: result.score,
        result,
      })
      .abortSignal(AbortSignal.timeout(5_000));
    if (error) throw new Error(error.message);
    return "saved";
  } catch (error) {
    console.warn("[history] save failed:", error instanceof Error ? error.message : error);
    return "failed";
  }
}
