import { generateText, Output } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import { saveAnalysis } from "../../../lib/history";

// The exact JSON shape we want back from the model
const matchSchema = z.object({
  jobTitle: z
    .string()
    .describe("Title of the advertised job, plus the company if named, e.g. \"Frontend Developer at Acme\". Ignore website menus and page headings. Empty string if no job title is given"),
  score: z.number().min(0).max(100).describe("Overall match score, 0-100"),
  summary: z.string().describe("2-3 sentence explanation of the score"),
  matchedSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
  cvSuggestions: z.array(z.string()).describe("Specific CV bullet rewrites"),
  coverLetter: z
    .string()
    .describe("Short cover letter draft (150-250 words) for this job"),
});

// Maximum run time on the hosting platform (Vercel), in seconds
export const maxDuration = 60;

// Models to try, in order. GEMINI_MODEL in .env.local (optional) goes first.
const MODELS = [
  process.env.GEMINI_MODEL,
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.6-flash",
  "gemini-3.7-flash",
  "gemini-3.8-flash",
].filter((m): m is string => Boolean(m));

export async function POST(request: Request) {
  const { cv, jobDescription } = await request.json();

  if (!cv || !jobDescription) {
    return Response.json(
      { error: "Both cv and jobDescription are required" },
      { status: 400 },
    );
  }

  const prompt = `You are a career coach helping a job seeker tailor their application.
Compare their CV to the job description.

Rules:
- Score only skills, experience, education and qualifications that are relevant to doing the job.
- Ignore eligibility, demographic and personal requirements: religion or church membership, nationality, age, gender, marital status, and similar. Never list these as missing skills and never score them.
- Only use information that is in the CV. Do not invent experience and do not speculate about conflicts or circumstances.
- Write the summary and suggestions addressed directly to the job seeker, using "you" and "your".
- Each CV suggestion must be a concrete, specific edit the job seeker can make.
- Also write a short cover letter (150-250 words) in the job seeker's voice, using only real experience from the CV. Use "[Your name]" as the sign-off and "Dear Hiring Manager," if no contact is named.

CV:
${cv}

JOB DESCRIPTION:
${jobDescription}`;

  // Total time budget, kept under maxDuration so we reply cleanly
  const deadline = Date.now() + 52_000;

  // Try each model in order; if one is busy or fails, move to the next
  for (const modelId of MODELS) {
    const remaining = deadline - Date.now();
    if (remaining < 5_000) break; // not enough time left for another try

    try {
      const { output } = await generateText({
        model: google(modelId),
        abortSignal: AbortSignal.timeout(Math.min(40_000, remaining)),
        maxRetries: 0,
        output: Output.object({ schema: matchSchema }),
        prompt,
      });
      const result = { ...output, model: modelId };
      const saveStatus = await saveAnalysis(jobDescription, result);
      return Response.json({ ...result, saveStatus });
    } catch (error) {
      // Log one short line per failure instead of the full error object
      const status = (error as { statusCode?: number }).statusCode ?? "n/a";
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[match] ${modelId} failed (status ${status}): ${message.slice(0, 120)}`);
    }
  }

  return Response.json(
    { error: "All AI models are busy right now. Please try again shortly." },
    { status: 503 },
  );
}
