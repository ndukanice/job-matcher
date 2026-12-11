import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB
const PDF_TYPE = "application/pdf";
const DOCX_TYPE =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

// Turn the uploaded file into plain text, depending on its type
async function readFileText(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();
  const name = file.name.toLowerCase();

  if (file.type === PDF_TYPE || name.endsWith(".pdf")) {
    const pdf = await getDocumentProxy(new Uint8Array(bytes));
    const { text } = await extractText(pdf, { mergePages: true });
    return text;
  }

  if (file.type === DOCX_TYPE || name.endsWith(".docx")) {
    const { value } = await mammoth.extractRawText({
      buffer: Buffer.from(bytes),
    });
    return value;
  }

  throw new UnsupportedFileError();
}

class UnsupportedFileError extends Error {}

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return Response.json({ error: "No file uploaded" }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return Response.json({ error: "File is larger than 5 MB" }, { status: 400 });
  }
  if (file.name.toLowerCase().endsWith(".doc")) {
    return Response.json(
      { error: "Old .doc files are not supported. Save it as .docx or PDF." },
      { status: 400 },
    );
  }

  try {
    const text = (await readFileText(file)).trim();

    if (!text) {
      return Response.json(
        { error: "No text found. The file may be a scanned image." },
        { status: 422 },
      );
    }
    return Response.json({ text });
  } catch (error) {
    if (error instanceof UnsupportedFileError) {
      return Response.json(
        { error: "Please upload a PDF or Word (.docx) file" },
        { status: 400 },
      );
    }
    return Response.json({ error: "Could not read this file" }, { status: 422 });
  }
}
