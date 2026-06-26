import { resolveMediaUrl } from "@/lib/resolveMediaUrl";

/**
 * Normalize description HTML before POST/PATCH: resolve relative image URLs to absolute,
 * drop ephemeral blob:/file: sources so listings don't show broken images.
 */
export function normalizeBannerDescriptionHtmlForSave(html: string): string {
  const raw = String(html ?? "");
  if (!/[<]/.test(raw)) return raw;
  if (typeof window === "undefined") return raw;
  try {
    const doc = new DOMParser().parseFromString(raw, "text/html");
    // Keep banner text visually consistent: drop pasted inline styles/classes that alter
    // font-size/font-family/weights/colors, but preserve explicit text alignment.
    doc.querySelectorAll<HTMLElement>("[style]").forEach((node) => {
      const textAlign = (node.style.textAlign || "").trim();
      if (textAlign === "left" || textAlign === "center" || textAlign === "right" || textAlign === "justify") {
        node.setAttribute("style", `text-align: ${textAlign};`);
      } else {
        node.removeAttribute("style");
      }
    });
    doc.querySelectorAll<HTMLElement>("[class]").forEach((node) => node.removeAttribute("class"));
    // Legacy HTML from copy-paste can contain <font>; unwrap while preserving content.
    doc.querySelectorAll("font").forEach((node) => {
      node.replaceWith(...Array.from(node.childNodes));
    });
    doc.querySelectorAll("img").forEach((node) => {
      const img = node as HTMLImageElement;
      const src = (img.getAttribute("src") ?? "").trim();
      if (!src) {
        img.remove();
        return;
      }
      if (src.startsWith("blob:") || src.startsWith("file:")) {
        img.remove();
        return;
      }
      if (src.startsWith("data:")) return;
      img.setAttribute("src", resolveMediaUrl(src));
    });
    return doc.body.innerHTML;
  } catch {
    return raw;
  }
}

/** Same resolution when rendering stored HTML in the admin UI (view drawer, etc.). */
export function normalizeBannerDescriptionHtmlForDisplay(html: string): string {
  return normalizeBannerDescriptionHtmlForSave(html);
}
