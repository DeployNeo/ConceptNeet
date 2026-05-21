"use client";

import type { DocumentFileType } from "@/types";

export async function extractTextFromPdf(buffer: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  if (typeof window !== "undefined") {
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
  }

  const loadingTask = pdfjs.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;
  const pages: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ");
    pages.push(pageText);
  }

  return pages.join("\n\n");
}

export async function extractTextFromDocx(buffer: ArrayBuffer): Promise<string> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ arrayBuffer: buffer });
  return result.value;
}

export async function extractTextFromFile(
  file: File
): Promise<{ text: string; fileType: DocumentFileType }> {
  const buffer = await file.arrayBuffer();
  const name = file.name.toLowerCase();

  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    const text = await extractTextFromPdf(buffer);
    return { text, fileType: "pdf" };
  }

  if (name.endsWith(".docx") || file.type.includes("wordprocessingml")) {
    const text = await extractTextFromDocx(buffer);
    return { text, fileType: "docx" };
  }

  throw new Error("Unsupported file type. Upload PDF or DOCX.");
}

export function fileToBlobUrl(file: File): string {
  return URL.createObjectURL(file);
}
