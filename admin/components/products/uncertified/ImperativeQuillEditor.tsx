"use client";

import { useEffect, useRef } from "react";

const QUILL_MODULES = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ["bold", "italic", "underline"],
    [{ list: "ordered" }, { list: "bullet" }],
    [{ align: [] }],
    ["link"],
    ["clean"],
  ],
};

/**
 * Quill without `react-quill` — avoids `findDOMNode` (broken under React 19 / some Next.js bundles).
 */
export function ImperativeQuillEditor({
  mountKey,
  initialHtml,
  onHtmlChange,
  placeholder,
  className,
}: {
  /** Bump when server-loaded content should replace the editor (e.g. URN / record id). */
  mountKey: string;
  initialHtml: string;
  onHtmlChange: (html: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const onHtmlChangeRef = useRef(onHtmlChange);
  onHtmlChangeRef.current = onHtmlChange;

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const QuillMod = await import("quill");
      await import("quill/dist/quill.snow.css");
      const Quill = QuillMod.default;
      if (cancelled || !wrapRef.current) return;

      wrapRef.current.innerHTML = "";
      const host = document.createElement("div");
      wrapRef.current.appendChild(host);

      const quill = new Quill(host, {
        theme: "snow",
        modules: QUILL_MODULES,
        placeholder: placeholder ?? "",
      });

      const html = initialHtml?.trim() ? initialHtml : "";
      if (html) {
        quill.clipboard.dangerouslyPasteHTML(html);
      }

      quill.on("text-change", () => {
        onHtmlChangeRef.current(quill.root.innerHTML);
      });
    })();

    return () => {
      cancelled = true;
      if (wrapRef.current) wrapRef.current.innerHTML = "";
    };
  }, [mountKey, initialHtml, placeholder]);

  return <div ref={wrapRef} className={className} style={{ minHeight: 140 }} />;
}
