// Same shape as the schema in src/app/api/match/route.ts
export type MatchResult = {
  jobTitle?: string; // missing from analyses saved before this was added
  score: number;
  summary: string;
  matchedSkills: string[];
  missingSkills: string[];
  cvSuggestions: string[];
  coverLetter: string;
  model: string;
};

// Keep in step with the check constraint in supabase/migrations
export const STATUSES = ["saved", "applied", "interview", "offer", "rejected"] as const;
export type Status = (typeof STATUSES)[number];

// What happened when the match API tried to save an analysis
export type SaveStatus = "saved" | "failed" | "signed-out" | "off";
