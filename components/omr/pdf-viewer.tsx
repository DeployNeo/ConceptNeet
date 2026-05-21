"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

interface PdfViewerProps {
  url: string;
  currentQuestion?: number;
  className?: string;
}

export function PdfViewer({ url, currentQuestion, className }: PdfViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pdfDoc, setPdfDoc] = useState<import("pdfjs-dist").PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1.15);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [useEmbed, setUseEmbed] = useState(false);

  const isBlob = url.startsWith("blob:");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      setUseEmbed(false);

      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

        const task = isBlob
          ? pdfjs.getDocument(url)
          : pdfjs.getDocument({ url, withCredentials: false });

        const doc = await task.promise;
        if (cancelled) return;
        setPdfDoc(doc);
        setTotalPages(doc.numPages);
        setPage(1);
      } catch (e) {
        if (!cancelled) {
          setUseEmbed(true);
          setError(
            e instanceof Error
              ? `${e.message} — using browser PDF viewer`
              : "Using browser PDF viewer"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [url, isBlob]);

  const renderPage = useCallback(async () => {
    if (!pdfDoc || !canvasRef.current || useEmbed) return;
    const pdfPage = await pdfDoc.getPage(page);
    const viewport = pdfPage.getViewport({ scale });
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.height = viewport.height;
    canvas.width = viewport.width;
    await pdfPage.render({ canvasContext: ctx, viewport, canvas }).promise;
  }, [pdfDoc, page, scale, useEmbed]);

  useEffect(() => {
    renderPage();
  }, [renderPage]);

  const embedSrc = `${url}#page=${page}&zoom=page-width`;

  return (
    <div className={cn("flex flex-col h-full glass rounded-xl overflow-hidden", className)}>
      <div className="flex items-center justify-between gap-2 p-2 border-b border-border/50 bg-background/40">
        <div className="flex items-center gap-1">
          {!useEmbed && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-xs text-muted-foreground min-w-[80px] text-center">
                {page} / {totalPages || "—"}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </>
          )}
          {useEmbed && (
            <span className="text-xs text-muted-foreground">Browser PDF view</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {!useEmbed && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setScale((s) => Math.max(0.6, s - 0.2))}
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="text-xs w-10 text-center">{Math.round(scale * 100)}%</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setScale((s) => Math.min(2.5, s + 0.2))}
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setScale(1.3)}
              >
                <Maximize2 className="h-4 w-4" />
              </Button>
            </>
          )}
          <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
            <a href={url} target="_blank" rel="noopener noreferrer" title="Open in new tab">
              <ExternalLink className="h-4 w-4" />
            </a>
          </Button>
        </div>
      </div>

      {currentQuestion && (
        <div className="px-3 py-1.5 text-xs bg-primary/10 text-primary border-b border-primary/20">
          Marking: Question {currentQuestion} — read from PDF on the left
        </div>
      )}

      <div className="flex-1 overflow-auto p-2 flex justify-center bg-muted/20 min-h-0">
        {loading && !useEmbed && (
          <p className="text-sm text-muted-foreground self-center">Loading PDF…</p>
        )}
        {useEmbed ? (
          <iframe
            title="Question paper PDF"
            src={embedSrc}
            className="w-full h-full min-h-[50vh] rounded-lg border border-border/40 bg-white"
          />
        ) : (
          !loading && (
            <canvas ref={canvasRef} className="shadow-lg max-w-full h-auto" />
          )
        )}
        {error && useEmbed && (
          <p className="text-xs text-muted-foreground absolute bottom-4 left-4 right-4 text-center">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
