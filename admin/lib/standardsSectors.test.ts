import { describe, expect, it } from "vitest";
import {
  appendSectorsToFormData,
  filterMultiselectOptionsForStandardsSectors,
  pickSectorIdsFromApi,
} from "./standardsSectors";

function readFormEntries(fd: FormData): [string, string][] {
  return Array.from(fd.entries()).map(([k, v]) => [k, String(v)]);
}

describe("filterMultiselectOptionsForStandardsSectors", () => {
  it("keeps only the four allowed sectors and orders them", () => {
    const out = filterMultiselectOptionsForStandardsSectors([
      { value: "9", label: "Agriculture" },
      { value: "3", label: "Building" },
      { value: "1", label: "Industries" },
      { value: "2", label: "Consumer Products" },
      { value: "4", label: "Facility Services" },
    ]);
    expect(out.map((o) => o.label)).toEqual([
      "Building",
      "Industries",
      "Consumer Products",
      "Facility Services",
    ]);
  });

  it("matches labels case-insensitively", () => {
    const out = filterMultiselectOptionsForStandardsSectors([
      { value: "10", label: "BUILDING" },
      { value: "11", label: "consumer products" },
    ]);
    expect(out).toHaveLength(2);
    expect(out[0]).toEqual({ value: "10", label: "Building" });
    expect(out[1]).toEqual({ value: "11", label: "Consumer Products" });
  });

  it("maps Industry / Industrial API labels to Industries", () => {
    const out = filterMultiselectOptionsForStandardsSectors([
      { value: "7", label: "Industry" },
      { value: "8", label: "Industrial" },
    ]);
    expect(out).toHaveLength(1);
    expect(out[0].label).toBe("Industries");
    expect(["7", "8"]).toContain(out[0].value);
  });
});

describe("pickSectorIdsFromApi", () => {
  it("reads legacy category_ids from API payloads", () => {
    expect(pickSectorIdsFromApi({ category_ids: [2, 3] })).toEqual([2, 3]);
    expect(pickSectorIdsFromApi({ category_id: "5" })).toEqual([5]);
  });
});

describe("appendSectorsToFormData", () => {
  it("sends sector and legacy category fields expected by standards API", () => {
    const fd = new FormData();
    appendSectorsToFormData(fd, ["2", "3", "2"]);
    const entries = readFormEntries(fd);

    expect(entries).toContainEqual(["sector_id", "2"]);
    expect(entries).toContainEqual(["category_id", "2"]);
    expect(entries).toContainEqual(["sector_ids", "[2,3]"]);
    expect(entries).toContainEqual(["category_ids", "[2,3]"]);
    expect(entries.filter(([k]) => k === "sector_ids[]")).toEqual([
      ["sector_ids[]", "2"],
      ["sector_ids[]", "3"],
    ]);
    expect(entries.filter(([k]) => k === "category_ids[]")).toEqual([
      ["category_ids[]", "2"],
      ["category_ids[]", "3"],
    ]);
  });
});
