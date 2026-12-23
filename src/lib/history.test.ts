import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./supabase/server", () => ({ getSession: vi.fn() }));

import { jobTitle, saveAnalysis } from "./history";
import { getSession } from "./supabase/server";

const result = {
  score: 72,
  summary: "Good match.",
  matchedSkills: ["React"],
  missingSkills: [],
  cvSuggestions: [],
  coverLetter: "Dear Hiring Manager, ...",
  model: "mock-model",
};

// A stand-in for the Supabase client that records what was inserted
function fakeSession(error: { message: string } | null = null) {
  const insert = vi.fn(() => ({ abortSignal: async () => ({ error }) }));
  const supabase = { from: vi.fn(() => ({ insert })) };
  vi.mocked(getSession).mockResolvedValue({
    supabase,
    user: { id: "user-1", email: "a@example.com" },
  } as never);
  return insert;
}

describe("jobTitle", () => {
  it("prefers the title the AI found", () => {
    expect(jobTitle("Jobs Companies Blog\nWe need...", " Frontend Developer ")).toBe("Frontend Developer");
  });
  it("uses the first line when the AI found no title", () => {
    expect(jobTitle("Frontend Developer\nWe need...", " ")).toBe("Frontend Developer");
  });
  it("uses the first line", () => {
    expect(jobTitle("\n  Frontend Developer \nWe need...")).toBe("Frontend Developer");
  });
  it("shortens long lines", () => {
    expect(jobTitle("x".repeat(200))).toHaveLength(80);
  });
});

describe("saveAnalysis", () => {
  beforeEach(() => vi.resetAllMocks());

  it("saves for the signed-in user", async () => {
    const insert = fakeSession();
    expect(await saveAnalysis("Frontend Developer", result)).toBe("saved");
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: "user-1", job_title: "Frontend Developer", score: 72 }),
    );
  });

  it("saves under the title the AI found", async () => {
    const insert = fakeSession();
    await saveAnalysis("Jobs Companies Blog", { ...result, jobTitle: "Nurse at Acme" });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ job_title: "Nurse at Acme" }));
  });

  it("saves nothing when signed out", async () => {
    vi.mocked(getSession).mockResolvedValue({ supabase: {}, user: null } as never);
    expect(await saveAnalysis("A job", result)).toBe("signed-out");
  });

  it("reports when Supabase is not set up", async () => {
    vi.mocked(getSession).mockResolvedValue({ supabase: null, user: null });
    expect(await saveAnalysis("A job", result)).toBe("off");
  });

  it("does not throw when the database fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    fakeSession({ message: "down" });
    expect(await saveAnalysis("A job", result)).toBe("failed");
  });
});
