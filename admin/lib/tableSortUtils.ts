/** Parse a table date/timestamp for newest-first sorting. */
export function parseTableTimestamp(value: unknown): number {
  const raw = String(value ?? "").trim();
  if (!raw || raw === "—" || raw === "-") return 0;

  const parsed = Date.parse(raw);
  if (Number.isFinite(parsed)) return parsed;

  const dmy = raw.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (dmy) {
    const d = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
    const t = d.getTime();
    return Number.isFinite(t) ? t : 0;
  }

  return 0;
}

type NewestFirstOptions = {
  dateFields?: string[];
  idFields?: string[];
};

/** Sort comparator: newest / highest id first. */
export function compareRowsNewestFirst(
  a: Record<string, unknown>,
  b: Record<string, unknown>,
  options: NewestFirstOptions = {}
): number {
  const dateFields =
    options.dateFields ??
    ["updatedAt", "createdAt", "createdOn", "createdDate", "addedOn", "date", "eventDateTime"];
  for (const field of dateFields) {
    const ta = parseTableTimestamp(a[field]);
    const tb = parseTableTimestamp(b[field]);
    if (ta !== tb) return tb - ta;
  }

  const idFields = options.idFields ?? ["categoryId", "sectorId", "sNo", "id", "requestId"];
  for (const field of idFields) {
    const ia = Number(a[field]);
    const ib = Number(b[field]);
    if (Number.isFinite(ia) && Number.isFinite(ib) && ia !== ib) return ib - ia;
  }

  return 0;
}
