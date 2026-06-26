import { SPONSOR_TIERS, type SummitPdfItem, type SummitSponsor } from "@/lib/summit.types";

export type SummitPdfDownloadItem = SummitPdfItem;

/** Lay out summit download pills: 4 PDFs → paired rows (Industrial + Buildings); 3 or fewer → one row. */
export function buildPdfDownloadRows(
  industrialPdfs: SummitPdfItem[],
  buildingsPdfs: SummitPdfItem[]
): SummitPdfDownloadItem[][] {
  const total = industrialPdfs.length + buildingsPdfs.length;
  if (total === 0) return [];

  if (total === 4) {
    const rowCount = Math.max(industrialPdfs.length, buildingsPdfs.length);
    const rows: SummitPdfDownloadItem[][] = [];
    for (let i = 0; i < rowCount; i++) {
      const row: SummitPdfDownloadItem[] = [];
      if (industrialPdfs[i]) row.push(industrialPdfs[i]);
      if (buildingsPdfs[i]) row.push(buildingsPdfs[i]);
      if (row.length > 0) rows.push(row);
    }
    return rows;
  }

  return [[...industrialPdfs, ...buildingsPdfs]];
}

export function summitPdfDisplayLabel(pdf: SummitPdfItem): string {
  return pdf.title.trim() || pdf.fileName.trim() || "Download";
}

/** Public summit page pill labels (defaults: Event / Pro). */
export function summitPdfPublicLabel(
  pdf: SummitPdfItem,
  category: "industrial" | "buildings"
): string {
  const custom = pdf.title.trim();
  if (custom) return custom;
  return category === "industrial" ? "Event" : "Pro";
}

export function formatSummitPublicDate(dateStr: string): string {
  const raw = String(dateStr ?? "").trim();
  if (!raw) return "";
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    const d = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    return d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  }
  try {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
    }
  } catch {
    // ignore
  }
  return raw;
}

export function splitBulletColumns(items: string[], columns = 3): string[][] {
  if (items.length === 0) return [];
  const size = Math.ceil(items.length / columns);
  return Array.from({ length: columns }, (_, i) => items.slice(i * size, (i + 1) * size)).filter(
    (col) => col.length > 0
  );
}

export function groupSponsorsByTier(sponsors: SummitSponsor[]): { tier: string; items: SummitSponsor[] }[] {
  const map = new Map<string, SummitSponsor[]>();
  for (const sponsor of sponsors) {
    const tier = sponsor.tier.trim() || "Partner";
    const list = map.get(tier) ?? [];
    list.push(sponsor);
    map.set(tier, list);
  }
  // Explicitly widen `tier` to `string` so we can safely append any unknown tiers found in data.
  const ordered: { tier: string; items: SummitSponsor[] }[] = SPONSOR_TIERS.filter((tier) => map.has(tier)).map(
    (tier) => ({
      tier: String(tier),
      items: map.get(tier)!,
    })
  );
  for (const [tier, items] of map.entries()) {
    if (!(SPONSOR_TIERS as readonly string[]).includes(tier)) {
      ordered.push({ tier, items });
    }
  }
  return ordered;
}

export type AgendaTab = { label: string; html: string };

export type SummitRegisterColumn = {
  title: string;
  items: string[];
};

/** Static “Who can Register?” block on the public summit page. */
export const SUMMIT_WHO_CAN_REGISTER = {
  title: "Who can Register?",
  subtitle: "Building sector professionals, industry stakeholders, and sustainability enthusiasts.",
  columns: [
    {
      title: "Building Sector",
      items: ["Interior Designers", "Engineers", "Government", "Architects"],
    },
    {
      title: "Industry & Others",
      items: ["Infrastructure", "Manufacturers", "Contractors", "Automotive Sector"],
    },
    {
      title: "Sustainability & Academia",
      items: ["Sustainability Enthusiasts", "Facility Managers", "Students/Academia", "Corporate"],
    },
  ] satisfies SummitRegisterColumn[],
};

/** Split rich-text agenda on h3/h4 headings into tab panels. */
export function parseAgendaTabs(html: string): AgendaTab[] {
  const trimmed = html.trim();
  if (!trimmed) return [];

  if (typeof DOMParser === "undefined") {
    return [{ label: "Agenda", html: trimmed }];
  }

  const doc = new DOMParser().parseFromString(trimmed, "text/html");
  const body = doc.body;
  const headings = body.querySelectorAll("h3, h4");
  if (headings.length === 0) {
    return [{ label: "Agenda", html: body.innerHTML }];
  }

  const tabs: AgendaTab[] = [];
  headings.forEach((heading, index) => {
    const label = heading.textContent?.trim() || `Topic ${index + 1}`;
    const parts: string[] = [];
    let node = heading.nextElementSibling;
    const nextHeading = headings[index + 1] ?? null;
    while (node && node !== nextHeading) {
      parts.push(node.outerHTML);
      node = node.nextElementSibling;
    }
    tabs.push({ label, html: parts.join("") || "<p>—</p>" });
  });
  return tabs;
}
