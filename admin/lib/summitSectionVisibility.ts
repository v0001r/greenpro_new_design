import type {
  SummitBanner,
  SummitPdfItem,
  SummitRichText,
  SummitSpeaker,
  SummitSponsor,
  SummitTextRow,
} from "@/lib/summit.types";

export function isRichTextEmpty(html: string): boolean {
  const stripped = String(html ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return !stripped;
}

export function hasBulletItemText(items: SummitTextRow[]): boolean {
  return items.some((item) => item.text.trim().length > 0);
}

export function isRichTextSectionFilled(value: SummitRichText): boolean {
  return !isRichTextEmpty(value.content);
}

export function isBannerFilled(banner: SummitBanner): boolean {
  return Boolean(banner.imageUrl.trim());
}

export function isBannerStarted(banner: SummitBanner): boolean {
  return isBannerFilled(banner);
}

export function isPdfFilled(pdf: SummitPdfItem | undefined): boolean {
  return Boolean(pdf?.fileUrl.trim());
}

export function isPdfStarted(pdf: SummitPdfItem | undefined): boolean {
  if (!pdf) return false;
  return Boolean(pdf.title.trim() || pdf.fileUrl.trim() || pdf.fileName.trim());
}

export function isSpeakerFilled(speaker: SummitSpeaker): boolean {
  return Boolean(speaker.name.trim() || speaker.imageUrl.trim());
}

export function isSpeakerStarted(speaker: SummitSpeaker): boolean {
  return Boolean(
    speaker.name.trim() ||
      speaker.imageUrl.trim() ||
      speaker.sub.trim() ||
      speaker.keyPoint.trim() ||
      speaker.tags?.length
  );
}

export function isSponsorFilled(sponsor: SummitSponsor): boolean {
  return Boolean(sponsor.name.trim() || sponsor.logoUrl.trim());
}

export function isSponsorStarted(sponsor: SummitSponsor): boolean {
  return isSponsorFilled(sponsor);
}
