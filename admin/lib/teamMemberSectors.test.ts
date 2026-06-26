import { describe, expect, it } from "vitest";
import {
  normalizeTeamMemberSectorSelection,
  pickTeamMemberSectorsFromApiRecord,
  TEAM_MEMBER_SECTOR_OPTIONS,
} from "./teamMemberSectors";

describe("teamMemberSectors", () => {
  it("exposes exactly four fixed sector options", () => {
    expect(TEAM_MEMBER_SECTOR_OPTIONS).toHaveLength(4);
    expect(TEAM_MEMBER_SECTOR_OPTIONS.map((o) => o.label)).toEqual([
      "Building",
      "Industries",
      "Consumer Products",
      "Facility Services",
    ]);
  });

  it("normalizes case-insensitive sector names", () => {
    expect(normalizeTeamMemberSectorSelection(["building", "FACILITY SERVICES"])).toEqual([
      "Building",
      "Facility Services",
    ]);
  });

  it("ignores unknown sector values", () => {
    expect(
      normalizeTeamMemberSectorSelection(["Building", "Unknown Sector", "Industries"])
    ).toEqual(["Building", "Industries"]);
  });

  it("reads sector names from API payloads", () => {
    expect(
      pickTeamMemberSectorsFromApiRecord({
        sector_names: ["Consumer Products", "Building"],
      })
    ).toEqual(["Consumer Products", "Building"]);
  });

  it("reads sector names from nested sector objects", () => {
    expect(
      pickTeamMemberSectorsFromApiRecord({
        sectors: [{ id: 9, name: "Industries" }, { name: "Building" }],
      })
    ).toEqual(["Industries", "Building"]);
  });
});
