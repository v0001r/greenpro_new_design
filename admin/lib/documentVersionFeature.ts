/** When true, version badges may load via latest-metadata (History always available). */
export function isDocumentVersionBadgeEnabled(): boolean {
  const raw = process.env.NEXT_PUBLIC_DOCUMENT_VERSION_BADGE;
  if (raw === undefined || raw === "") return false;
  return raw === "1" || raw.toLowerCase() === "true";
}
