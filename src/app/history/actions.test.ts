import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../lib/supabase/server", () => ({ getSession: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`redirect:${to}`);
  }),
}));

import { getSession } from "../../lib/supabase/server";
import { deleteAnalysis, updateStatus } from "./actions";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
}

describe("history actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("sends signed-out callers to sign in", async () => {
    vi.mocked(getSession).mockResolvedValue({ supabase: {}, user: null } as never);
    await expect(deleteAnalysis(form({ id: "1" }))).rejects.toThrow("redirect:/login");
    await expect(updateStatus(form({ id: "1", status: "applied" }))).rejects.toThrow("redirect:/login");
  });

  it("rejects an unknown status without touching the database", async () => {
    const supabase = { from: vi.fn() };
    vi.mocked(getSession).mockResolvedValue({ supabase, user: { id: "u" } } as never);
    await expect(updateStatus(form({ id: "1", status: "hired!" }))).rejects.toThrow("Unknown status");
    expect(supabase.from).not.toHaveBeenCalled();
  });
});
