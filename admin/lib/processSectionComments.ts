/** Admin/vendor process tab comments — pack comment + technical advice for API storage. */

export const SECTION_TECH_DELIMITER = '\n\n---TECHNICAL_ADVISE---\n\n';
export const SECTION_FINAL_REVIEW_META_DELIMITER = '\n\n---FINAL_REVIEW_META---\n\n';

export function parseSectionComment(raw: unknown): {
  commentHtml: string;
  technicalHtml: string;
  credits: string;
  maxCredits: string;
} {
  const text =
    typeof raw === 'string' ? raw : raw != null && typeof raw === 'number' ? String(raw) : '';
  if (!text) return { commentHtml: '', technicalHtml: '', credits: '', maxCredits: '' };
  if (text.includes(SECTION_FINAL_REVIEW_META_DELIMITER)) {
    const [commentHtmlRaw, metaRaw] = text.split(SECTION_FINAL_REVIEW_META_DELIMITER);
    let technicalHtml = "";
    let credits = "";
    let maxCredits = "";
    try {
      const parsed = JSON.parse(metaRaw ?? "") as Record<string, unknown>;
      technicalHtml = String(parsed.technicalHtml ?? "").trim();
      credits = String(parsed.credits ?? "").trim();
      maxCredits = String(parsed.maxCredits ?? "").trim();
    } catch {
      technicalHtml = "";
      credits = "";
      maxCredits = "";
    }
    return {
      commentHtml: commentHtmlRaw ?? "",
      technicalHtml,
      credits,
      maxCredits,
    };
  }
  if (!text.includes(SECTION_TECH_DELIMITER)) {
    return { commentHtml: text, technicalHtml: '', credits: '', maxCredits: '' };
  }
  const [commentHtml, technicalHtml] = text.split(SECTION_TECH_DELIMITER);
  return { commentHtml: commentHtml ?? '', technicalHtml: technicalHtml ?? '', credits: '', maxCredits: '' };
}

export function buildSectionCommentPayload(
  commentHtml: string,
  technicalHtml: string,
  options?: { credits?: string; maxCredits?: string }
): string {
  const c = commentHtml.trim();
  const t = technicalHtml.trim();
  const credits = String(options?.credits ?? "").trim();
  const maxCredits = String(options?.maxCredits ?? "").trim();
  if (options) {
    return `${c}${SECTION_FINAL_REVIEW_META_DELIMITER}${JSON.stringify({
      technicalHtml: t,
      credits,
      maxCredits,
    })}`;
  }
  if (c && t) return `${c}${SECTION_TECH_DELIMITER}${t}`;
  return c || t;
}

/** Plain text for validation / rejection payloads (strips rich HTML). */
export function stripHtmlToPlainText(html: string): string {
  const raw = String(html ?? "").trim();
  if (!raw) return "";
  if (!raw.includes("<")) return raw.replace(/\s+/g, " ").trim();
  if (typeof document !== "undefined") {
    const el = document.createElement("div");
    el.innerHTML = raw;
    return (el.textContent ?? "").replace(/\s+/g, " ").trim();
  }
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function hasMeaningfulAdminComment(raw: unknown): boolean {
  const { commentHtml } = parseSectionComment(raw);
  return stripHtmlToPlainText(commentHtml).length > 0;
}

export type ParsedSectionComment = {
  commentHtml: string;
  technicalHtml: string;
  credits: string;
  maxCredits: string;
};

/** True when a tab has any saved admin review content worth showing (certified read-only view). */
export function hasMeaningfulAdminSectionReviewContent(
  parsed: ParsedSectionComment,
  options?: { includeCredits?: boolean }
): boolean {
  if (stripHtmlToPlainText(parsed.commentHtml).length > 0) return true;
  if (stripHtmlToPlainText(parsed.technicalHtml).length > 0) return true;
  if (options?.includeCredits) {
    if (String(parsed.credits ?? "").trim()) return true;
    if (String(parsed.maxCredits ?? "").trim()) return true;
  }
  return false;
}

export function hasMeaningfulAdminSectionReviewContentFromRaw(
  raw: unknown,
  options?: { includeCredits?: boolean }
): boolean {
  return hasMeaningfulAdminSectionReviewContent(parseSectionComment(raw), options);
}
