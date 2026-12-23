import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock the AI call so tests are fast, free and predictable
vi.mock("ai", () => ({
  generateText: vi.fn(),
  Output: { object: vi.fn(() => ({})) },
}));
vi.mock("../../../lib/history", () => ({
  saveAnalysis: vi.fn(async () => "saved"),
}));
vi.mock("@ai-sdk/google", () => ({
  google: vi.fn((id: string) => id),
}));

import { generateText } from "ai";
import { POST } from "./route";

const fakeResult = {
  score: 72,
  summary: "Good match.",
  matchedSkills: ["React"],
  missingSkills: ["Vitest"],
  cvSuggestions: ["Add tests"],
  coverLetter: "Dear Hiring Manager, ...",
};

function send(payload: unknown) {
  return POST(
    new Request("http://localhost/api/match", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  );
}

describe("POST /api/match", () => {
  beforeEach(() => vi.resetAllMocks());

  it("returns 400 when the CV is missing", async () => {
    const response = await send({ jobDescription: "Frontend dev" });
    expect(response.status).toBe(400);
    expect(generateText).not.toHaveBeenCalled(); // no wasted AI call
  });

  it("returns 400 when the job description is missing", async () => {
    const response = await send({ cv: "My CV" });
    expect(response.status).toBe(400);
  });

  it("returns the analysis and the model that answered", async () => {
    vi.mocked(generateText).mockResolvedValueOnce({ output: fakeResult } as never);

    const response = await send({ cv: "My CV", jobDescription: "A job" });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.score).toBe(72);
    expect(body.saveStatus).toBe("saved");
    expect(body.matchedSkills).toEqual(["React"]);
    expect(body.coverLetter).toContain("Dear Hiring Manager");
    expect(body.model).toBe("gemini-3.5-flash-lite"); // first model in the list
  });

  it("falls back to the next model when the first one fails", async () => {
    vi.mocked(generateText)
      .mockRejectedValueOnce(Object.assign(new Error("busy"), { statusCode: 503 }))
      .mockResolvedValueOnce({ output: fakeResult } as never);

    const response = await send({ cv: "My CV", jobDescription: "A job" });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(generateText).toHaveBeenCalledTimes(2);
    expect(body.model).toBe("gemini-3.5-flash"); // second model in the list
  });

  it("returns 503 when every model fails", async () => {
    vi.mocked(generateText).mockRejectedValue(new Error("down"));

    const response = await send({ cv: "My CV", jobDescription: "A job" });
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.error).toMatch(/busy/i);
  });

  it("tells the AI to ignore religion and other personal requirements", async () => {
    vi.mocked(generateText).mockResolvedValueOnce({ output: fakeResult } as never);

    await send({ cv: "My CV", jobDescription: "A job" });
    const call = vi.mocked(generateText).mock.calls[0][0] as { prompt: string };

    expect(call.prompt).toMatch(/religion/i);
    expect(call.prompt).toContain("My CV");
    expect(call.prompt).toContain("A job");
  });
});
