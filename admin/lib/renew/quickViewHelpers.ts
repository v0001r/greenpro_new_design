export type ManufacturingUnitGroup = {
  eoiNo: string;
  productName: string;
  units: Array<{ plantName?: string; plantLocation?: string; stateName?: string }>;
};

export function formatQuickViewAmount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0.00";
  return value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function buildManufacturingUnitGroups(args: {
  plants: Array<Record<string, unknown>>;
  products: Array<Record<string, unknown>>;
  defaultEoi?: string;
  defaultProductName?: string;
}): ManufacturingUnitGroup[] {
  const { plants, products, defaultEoi = "—", defaultProductName = "—" } = args;
  const eoiToProductName = new Map<string, string>();
  for (const pd of products) {
    const eoi = String(pd.eoiNo ?? pd.eoi_no ?? pd.eoiNumber ?? "").trim();
    const name = String(pd.productName ?? pd.product_name ?? "").trim();
    if (eoi) eoiToProductName.set(eoi, name || "—");
  }

  const groups: ManufacturingUnitGroup[] = [];
  const groupIndex = new Map<string, number>();

  for (const unit of plants) {
    const eoiNo = String(unit.eoiNo ?? unit.eoi_no ?? defaultEoi).trim() || defaultEoi;
    const productName = eoiToProductName.get(eoiNo) || defaultProductName;
    const plantName =
      typeof unit.plantName === "string" && unit.plantName.trim()
        ? unit.plantName.trim()
        : typeof unit.plant_name === "string" && unit.plant_name.trim()
          ? unit.plant_name.trim()
          : typeof unit.name === "string" && unit.name.trim()
            ? unit.name.trim()
            : undefined;
    const plantLocation =
      typeof unit.plantLocation === "string" && unit.plantLocation.trim()
        ? unit.plantLocation.trim()
        : typeof unit.plant_location === "string" && unit.plant_location.trim()
          ? unit.plant_location.trim()
          : typeof unit.location === "string" && unit.location.trim()
            ? unit.location.trim()
            : typeof unit.city === "string" && unit.city.trim()
              ? unit.city.trim()
              : undefined;
    const stateName =
      typeof unit.stateName === "string" && unit.stateName.trim()
        ? unit.stateName.trim()
        : typeof unit.state_name === "string" && unit.state_name.trim()
          ? unit.state_name.trim()
          : typeof unit.state === "string" && unit.state.trim()
            ? unit.state.trim()
            : undefined;

    if (!plantName && !plantLocation) continue;

    const existingIdx = groupIndex.get(eoiNo);
    if (existingIdx === undefined) {
      groupIndex.set(eoiNo, groups.length);
      groups.push({ eoiNo, productName, units: [{ plantName, plantLocation, stateName }] });
    } else {
      groups[existingIdx]?.units.push({ plantName, plantLocation, stateName });
    }
  }

  return groups;
}
