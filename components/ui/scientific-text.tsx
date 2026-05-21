"use client";

import { useEffect, useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { cn } from "@/lib/utils";
import { normalizeScientificContent, splitScientificSegments } from "@/lib/scientific-text";

let mhchemLoaded = false;

function ensureMhchem() {
  if (mhchemLoaded || typeof window === "undefined") return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("katex/contrib/mhchem/mhchem.js");
    mhchemLoaded = true;
  } catch {
    // mhchem optional
  }
}

function renderLatex(latex: string, displayMode: boolean): string {
  ensureMhchem();
  try {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      strict: "ignore",
      trust: true,
      output: "html",
    });
  } catch {
    return latex.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
}

interface ScientificTextProps {
  content: string;
  className?: string;
  as?: "span" | "div" | "p";
}

export function ScientificText({ content, className, as = "span" }: ScientificTextProps) {
  useEffect(() => {
    ensureMhchem();
  }, []);

  const nodes = useMemo(() => {
    const segments = splitScientificSegments(content);

    return segments.map((seg, i) => {
      if (seg.kind === "block") {
        return (
          <div
            key={i}
            className="my-2 overflow-x-auto text-center [&_.katex]:text-base"
            dangerouslySetInnerHTML={{ __html: renderLatex(seg.value, true) }}
          />
        );
      }

      if (seg.kind === "inline") {
        return (
          <span
            key={i}
            className="inline-block align-middle mx-0.5 [&_.katex]:text-[1.05em]"
            dangerouslySetInnerHTML={{ __html: renderLatex(seg.value, false) }}
          />
        );
      }

      const text = seg.value;
      if (!text) return null;

      if (/[_^\\]/.test(text) && text.length < 200 && !text.includes("$")) {
        return (
          <span
            key={i}
            className="inline-block align-middle"
            dangerouslySetInnerHTML={{ __html: renderLatex(text.trim(), false) }}
          />
        );
      }

      return (
        <span key={i} className="whitespace-pre-wrap">
          {text}
        </span>
      );
    });
  }, [content]);

  const normalized = normalizeScientificContent(content);
  const Tag = as;

  return (
    <Tag className={cn("scientific-text leading-relaxed break-words", className)}>
      {nodes.length > 0 ? nodes : normalized}
    </Tag>
  );
}
