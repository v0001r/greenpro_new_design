import type {
  UncertifiedEoi,
  UncertifiedManufacturer,
  UncertifiedUrn,
} from "@/lib/adminProductsList";
import type { UncertifiedProductsUrnFilter } from "@/lib/adminProductsListFilters";

export type UncertifiedFacetFilterOptions = {
  value: string;
  label: string;
};

export type UncertifiedProductsListClientFilterInput = {
  statusFilter: UncertifiedProductsUrnFilter[];
  fromDate: string;
  toDate: string;
  search: string;
  categoryFilterIds: string[];
  sectorFilterIds: string[];
  stateFilterText: string;
  cityFilterText: string;
  filterCategoryOptions: UncertifiedFacetFilterOptions[];
  sectorFilterOptions: UncertifiedFacetFilterOptions[];
};

export function applyUncertifiedProductFacetFilters(
  eois: UncertifiedEoi[],
  input: Pick<
    UncertifiedProductsListClientFilterInput,
    | "categoryFilterIds"
    | "sectorFilterIds"
    | "stateFilterText"
    | "cityFilterText"
    | "filterCategoryOptions"
    | "sectorFilterOptions"
  >
): UncertifiedEoi[] {
  let out = eois;
  if (input.categoryFilterIds.length) {
    const idSet = new Set(input.categoryFilterIds);
    const labelSet = new Set(
      input.categoryFilterIds
        .map(
          (id) =>
            input.filterCategoryOptions.find((o) => o.value === id)?.label?.trim().toLowerCase() ??
            ""
        )
        .filter(Boolean)
    );
    out = out.filter((e) => {
      if (e.categoryMongoId && idSet.has(e.categoryMongoId)) return true;
      const catLabel = (e.category || "").trim().toLowerCase();
      return catLabel && labelSet.has(catLabel);
    });
  }
  if (input.sectorFilterIds.length) {
    const idSet = new Set(input.sectorFilterIds);
    const labelSet = new Set(
      input.sectorFilterIds
        .map(
          (id) =>
            input.sectorFilterOptions.find((o) => o.value === id)?.label?.trim().toLowerCase() ??
            ""
        )
        .filter(Boolean)
    );
    out = out.filter((e) => {
      if (e.sectorId && idSet.has(String(e.sectorId).trim())) return true;
      const secLabel = (e.sector || "").trim().toLowerCase();
      return secLabel && labelSet.has(secLabel);
    });
  }
  const st = input.stateFilterText.trim();
  if (st) {
    const q = st.toLowerCase();
    out = out.filter((e) => (e.state || "").toLowerCase().includes(q));
  }
  const ct = input.cityFilterText.trim();
  if (ct) {
    const q = ct.toLowerCase();
    out = out.filter((e) => (e.city || "").toLowerCase().includes(q));
  }
  return out;
}

/** Matches the un-certified products table: API rows refined client-side to what the user filtered. */
export function filterUncertifiedManufacturersForDisplay(
  manufacturers: UncertifiedManufacturer[],
  input: UncertifiedProductsListClientFilterInput
): UncertifiedManufacturer[] {
  const fromTs = input.fromDate ? new Date(input.fromDate).getTime() : 0;
  const toEndTs = input.toDate
    ? (() => {
        const d = new Date(input.toDate);
        d.setHours(23, 59, 59, 999);
        return d.getTime();
      })()
    : 0;
  const q = input.search.trim().toLowerCase();

  return manufacturers
    .map((mfr) => {
      let urns = mfr.urns
        .map((row) => {
          let eois = row.eois;

          if (input.statusFilter.length > 0) {
            const pendingSelected = input.statusFilter.includes("Pending");
            const submittedSelected = input.statusFilter.includes("Submitted");
            const matchesPending =
              pendingSelected &&
              (row.status === "Pending" || row.eois.some((e) => e.status === "Pending"));
            const matchesSubmitted =
              submittedSelected &&
              (row.status === "Submitted" || row.eois.some((e) => e.status === "Submitted"));
            const matches =
              pendingSelected && submittedSelected
                ? matchesPending || matchesSubmitted
                : pendingSelected
                  ? matchesPending
                  : submittedSelected
                    ? matchesSubmitted
                    : true;
            if (!matches) return null;

            if (pendingSelected && submittedSelected) {
              eois = row.eois.filter((e) => e.status === "Pending" || e.status === "Submitted");
            } else if (pendingSelected) {
              eois = row.eois.filter((e) => e.status === "Pending");
            } else if (submittedSelected) {
              eois = row.eois.filter((e) => e.status === "Submitted");
            }
            if (!eois.length) return null;
          }

          eois = applyUncertifiedProductFacetFilters(eois, input);
          if (!eois.length) return null;
          return { ...row, eois, totalEoi: eois.length };
        })
        .filter((row): row is UncertifiedUrn => row != null);

      urns = urns.filter((row) => {
        const t = new Date(row.createdDateIso).getTime();
        if (input.fromDate && Number.isFinite(t) && t < fromTs) return false;
        if (input.toDate && Number.isFinite(t) && t > toEndTs) return false;
        return true;
      });

      if (q) {
        const mfrMatch = mfr.name.toLowerCase().includes(q);
        urns = urns
          .map((row) => {
            const urnMatch = row.urn.toLowerCase().includes(q);
            let eois = row.eois;
            if (!mfrMatch && !urnMatch) {
              eois = eois.filter(
                (e) =>
                  e.eoiNumber.toLowerCase().includes(q) ||
                  (e.productName || "").toLowerCase().includes(q) ||
                  (e.clientName || "").toLowerCase().includes(q)
              );
            }
            if (!eois.length) return null;
            return { ...row, eois, totalEoi: eois.length };
          })
          .filter((row): row is UncertifiedUrn => row != null);
      }

      const totalEois = urns.reduce((sum, u) => sum + u.eois.length, 0);
      return { ...mfr, urns, totalUrns: urns.length, totalEois };
    })
    .filter((mfr) => mfr.urns.length > 0);
}

export function countUncertifiedExportRows(manufacturers: UncertifiedManufacturer[]): number {
  return manufacturers.reduce(
    (sum, mfr) => sum + mfr.urns.reduce((urnSum, urn) => urnSum + urn.eois.length, 0),
    0
  );
}
