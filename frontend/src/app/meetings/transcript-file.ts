const textExtensions = [".txt", ".md", ".csv", ".tsv", ".log", ".srt", ".vtt", ".json"];
export const transcriptFileTypes = [".pdf", ".docx", ...textExtensions].join(",");
const maxFileBytes = 10 * 1024 * 1024;

async function readPdf(data: ArrayBuffer) {
  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
  GlobalWorkerOptions.workerSrc ||= "/pdfjs/pdf.worker.min.mjs";
  const task = getDocument({ data, isEvalSupported: false, stopAtErrors: true });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 150) throw new Error("Choose a PDF with 150 pages or fewer.");
    const pages: string[] = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const { items } = await page.getTextContent();
      pages.push(items.map(item => "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "").join(""));
      page.cleanup();
    }
    return pages.join("\n\n");
  } catch (error) {
    if (error instanceof Error && error.name === "PasswordException") {
      throw new Error("Unlock the PDF before uploading it.");
    }
    throw error;
  } finally {
    await task.destroy();
  }
}

function readText(data: ArrayBuffer) {
  const bytes = new Uint8Array(data);
  const encoding = bytes[0] === 0xff && bytes[1] === 0xfe ? "utf-16le"
    : bytes[0] === 0xfe && bytes[1] === 0xff ? "utf-16be" : "utf-8";
  const text = new TextDecoder(encoding, { fatal: true }).decode(data);
  if (text.includes("\0")) throw new Error("Choose a plain-text transcript file.");
  return text;
}

export async function extractTranscriptFile(file: File) {
  const extension = file.name.toLowerCase().match(/\.[^.]+$/)?.[0] ?? "";
  if (!transcriptFileTypes.split(",").includes(extension)) {
    throw new Error("Choose a PDF, Word (.docx), or supported text file.");
  }
  if (file.size > maxFileBytes) throw new Error("Choose a file of 10 MB or less.");
  if (!file.size) throw new Error("This file is empty.");

  const data = await file.arrayBuffer();
  let text: string;
  if (extension === ".pdf") {
    text = await readPdf(data);
  } else if (extension === ".docx") {
    const { extractRawText } = await import("mammoth");
    text = (await extractRawText({ arrayBuffer: data })).value;
  } else {
    text = readText(data);
  }
  const transcript = text.replace(/\r\n?/g, "\n").trim();
  if (!transcript) {
    throw new Error(extension === ".pdf"
      ? "This PDF has no selectable text. Upload a text-based PDF or paste the transcript."
      : "This file does not contain any text.");
  }
  return transcript;
}
