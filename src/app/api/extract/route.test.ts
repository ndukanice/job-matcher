import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock the file-reading libraries: we test OUR route logic, not theirs
vi.mock("unpdf", () => ({
  getDocumentProxy: vi.fn(async () => ({})),
  extractText: vi.fn(async () => ({ text: "  PDF CV text  " })),
}));
vi.mock("mammoth", () => ({
  default: { extractRawText: vi.fn(async () => ({ value: "Word CV text" })) },
}));

import { extractText } from "unpdf";
import { POST } from "./route";

// Helper: send a fake file to the route like the browser would
async function upload(file?: File) {
  const formData = new FormData();
  if (file) formData.append("file", file);
  const request = new Request("http://localhost/api/extract", {
    method: "POST",
    body: formData,
  });
  const response = await POST(request);
  return { status: response.status, body: await response.json() };
}

describe("POST /api/extract", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 400 when no file is sent", async () => {
    const { status, body } = await upload();
    expect(status).toBe(400);
    expect(body.error).toMatch(/no file/i);
  });

  it("extracts and trims text from a PDF", async () => {
    const file = new File(["x"], "cv.pdf", { type: "application/pdf" });
    const { status, body } = await upload(file);
    expect(status).toBe(200);
    expect(body.text).toBe("PDF CV text");
  });

  it("extracts text from a .docx file", async () => {
    const file = new File(["x"], "cv.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    const { status, body } = await upload(file);
    expect(status).toBe(200);
    expect(body.text).toBe("Word CV text");
  });

  it("detects a PDF by its extension even if the type is wrong", async () => {
    const file = new File(["x"], "cv.PDF", { type: "" });
    const { status } = await upload(file);
    expect(status).toBe(200);
  });

  it("rejects old .doc files with a helpful message", async () => {
    const file = new File(["x"], "cv.doc", { type: "application/msword" });
    const { status, body } = await upload(file);
    expect(status).toBe(400);
    expect(body.error).toMatch(/\.doc/);
  });

  it("rejects unsupported file types", async () => {
    const file = new File(["x"], "cv.txt", { type: "text/plain" });
    const { status, body } = await upload(file);
    expect(status).toBe(400);
    expect(body.error).toMatch(/PDF or Word/);
  });

  it("rejects files larger than 5 MB", async () => {
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "cv.pdf", {
      type: "application/pdf",
    });
    const { status, body } = await upload(big);
    expect(status).toBe(400);
    expect(body.error).toMatch(/5 MB/);
  });

  it("returns 422 when the file has no text (scanned image)", async () => {
    vi.mocked(extractText).mockResolvedValueOnce({ totalPages: 1, text: "   " });
    const file = new File(["x"], "scan.pdf", { type: "application/pdf" });
    const { status, body } = await upload(file);
    expect(status).toBe(422);
    expect(body.error).toMatch(/no text/i);
  });
});
