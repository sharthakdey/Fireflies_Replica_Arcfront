import { copyFile, mkdir } from "node:fs/promises";

const publicFolder = new URL("../public/pdfjs/", import.meta.url);
await mkdir(publicFolder, { recursive: true });
await copyFile(
  new URL("../node_modules/pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url),
  new URL("pdf.worker.min.mjs", publicFolder),
);
