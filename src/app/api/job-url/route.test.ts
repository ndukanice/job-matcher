import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("node:dns/promises", () => ({
  lookup: vi.fn(async (host: string) =>
    host === "localhost"
      ? [{ address: "127.0.0.1", family: 4 }]
      : [{ address: "93.184.216.34", family: 4 }],
  ),
}));

import { POST } from "./route";

function send(payload: unknown) {
  return POST(
    new Request("http://localhost/api/job-url", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  );
}

describe("POST /api/job-url", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("rejects an invalid link", async () => {
    expect((await send({ url: "not a url" })).status).toBe(400);
  });

  it("rejects non-http links", async () => {
    expect((await send({ url: "file:///etc/passwd" })).status).toBe(400);
  });

  it("blocks localhost without fetching", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    const response = await send({ url: "http://localhost:3000/secret" });
    expect(response.status).toBe(400);
    expect(spy).not.toHaveBeenCalled();
  });

  it("returns the page text", async () => {
    const body = "<p>" + "We need a React developer. ".repeat(20) + "</p>";
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(body));
    const response = await send({ url: "https://example.com/job" });
    expect(response.status).toBe(200);
    expect((await response.json()).text).toContain("React developer");
  });

  it("asks the user to paste when the page has too little text", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("<div id='root'></div>"),
    );
    expect((await send({ url: "https://example.com/job" })).status).toBe(422);
  });
});
