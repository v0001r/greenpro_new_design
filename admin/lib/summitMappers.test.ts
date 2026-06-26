import { describe, expect, it } from "vitest";
import { buildOccupiedSummitYears, parseSummitDetailPayload } from "./summitMappers";
import type { SummitListItem } from "./summit.types";

describe("buildOccupiedSummitYears", () => {
  it("collects years and excludes the summit being edited", () => {
    const items: SummitListItem[] = [
      {
        id: "a",
        year: "2026",
        title: "Summit A",
        slug: "summit-a",
        date: "",
        location: "",
        status: "active",
        coverImageUrl: null,
        speakerCount: 0,
        sponsorCount: 0,
        bannerCount: 0,
        createdAt: "",
        updatedAt: "",
      },
      {
        id: "b",
        year: "2025",
        title: "Summit B",
        slug: "summit-b",
        date: "",
        location: "",
        status: "inactive",
        coverImageUrl: null,
        speakerCount: 0,
        sponsorCount: 0,
        bannerCount: 0,
        createdAt: "",
        updatedAt: "",
      },
    ];

    expect(Array.from(buildOccupiedSummitYears(items))).toEqual(["2026", "2025"]);
    expect(Array.from(buildOccupiedSummitYears(items, "a"))).toEqual(["2025"]);
  });
});

describe("parseSummitDetailPayload speaker mapping", () => {
  it("keeps key point text separate from tag pills", () => {
    const data = parseSummitDetailPayload({
      speakers: [
        {
          id: "speaker-1",
          name: "Jane Doe",
          sub: "CEO",
          keyPoint: "Sustainability leader",
          tags: ["Green Building", "Policy"],
        },
      ],
    });

    expect(data.speakers[0]?.keyPoint).toBe("Sustainability leader");
    expect(data.speakers[0]?.tags).toEqual(["Green Building", "Policy"]);
  });

  it("parses nested highlights, focused area, outcomes, and agenda sections", () => {
    const data = parseSummitDetailPayload({
      highlights: {
        highlightsTitle: "Summit Highlights",
        highlights: [{ id: "h1", text: "Keynote sessions" }],
      },
      "focused-area": {
        focusedAreaTitle: "Our Focus",
        focusedAreas: [{ id: "f1", text: "Green buildings" }],
      },
      eventOutcomes: {
        eventOutcomesTitle: "Outcomes",
        eventOutcomes: [{ id: "o1", content: "New partnerships" }],
      },
      agenda: {
        title: "Day 1 Agenda",
        content: "<p>Opening remarks</p>",
      },
    });

    expect(data.highlightsTitle).toBe("Summit Highlights");
    expect(data.highlights[0]?.text).toBe("Keynote sessions");
    expect(data.focusedAreaTitle).toBe("Our Focus");
    expect(data.areaPoints[0]?.text).toBe("Green buildings");
    expect(data.eventOutcomesTitle).toBe("Outcomes");
    expect(data.eventOutcomes[0]?.text).toBe("New partnerships");
    expect(data.agenda.title).toBe("Day 1 Agenda");
    expect(data.agenda.content).toContain("Opening remarks");
  });

  it("parses bullet lists from richSections payloads", () => {
    const data = parseSummitDetailPayload({
      richSections: [
        {
          type: "highlights",
          title: "Highlights",
          items: ["Networking", "Workshops"],
        },
        {
          type: "focused-area",
          title: "Focus",
          focusedAreas: ["Industrial", "Buildings"],
        },
        {
          type: "event-outcomes",
          title: "Outcomes",
          outcomes: ["Policy alignment"],
        },
        {
          type: "agenda",
          title: "Agenda",
          content: "<p>Welcome</p>",
        },
      ],
    });

    expect(data.highlights.map((item) => item.text)).toEqual(["Networking", "Workshops"]);
    expect(data.areaPoints.map((item) => item.text)).toEqual(["Industrial", "Buildings"]);
    expect(data.eventOutcomes[0]?.text).toBe("Policy alignment");
    expect(data.agenda.content).toContain("Welcome");
  });

  it("does not echo duplicated tag arrays into key point text", () => {
    const data = parseSummitDetailPayload({
      speakers: [
        {
          id: "speaker-1",
          name: "Jane Doe",
          sub: "CEO",
          keyPoints: ["Green Building", "Policy"],
          tags: ["Green Building", "Policy"],
        },
      ],
    });

    expect(data.speakers[0]?.keyPoint).toBe("");
    expect(data.speakers[0]?.tags).toEqual(["Green Building", "Policy"]);
  });
});
