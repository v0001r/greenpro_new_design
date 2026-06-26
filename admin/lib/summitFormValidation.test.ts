import { describe, expect, it } from "vitest";
import { emptySummit } from "./summit.types";
import {
  SUMMIT_DATE_YEAR_MISMATCH_MSG,
  SUMMIT_TITLE_MIN_MSG,
  SUMMIT_YEAR_DUPLICATE_MSG,
  applySummitSectionFromBaseline,
  discardSummitTabDrafts,
  summitDateInputBounds,
  validateBasicFields,
  validateSummitBoundedText,
  validateSummitDateInYear,
  validateSummitSection,
  validateSummitYearUnique,
} from "./summitFormValidation";

describe("summit year validation", () => {
  it("requires a year on create", () => {
    const errors = validateBasicFields({
      year: "",
      title: "GreenPro Summit",
      slug: "greenpro-summit",
      date: "2026-06-01",
      location: "",
      status: "active",
    });
    expect(errors["basic.year"]).toBe("Summit year is required.");
  });

  it("blocks duplicate summit years", () => {
    const errors = validateBasicFields(
      {
        year: "2026",
        title: "GreenPro Summit",
        slug: "greenpro-summit",
        date: "2026-06-01",
        location: "",
        status: "active",
      },
      { occupiedYears: new Set(["2026"]) }
    );
    expect(errors["basic.year"]).toBe(SUMMIT_YEAR_DUPLICATE_MSG);
    expect(validateSummitYearUnique("2026", new Set(["2026"]))).toBe(SUMMIT_YEAR_DUPLICATE_MSG);
    expect(validateSummitYearUnique("2025", new Set(["2026"]))).toBeNull();
  });
});

describe("summit date validation", () => {
  it("limits the date picker to the selected summit year", () => {
    expect(summitDateInputBounds("2026")).toEqual({ min: "2026-01-01", max: "2026-12-31" });
    expect(summitDateInputBounds("")).toBeUndefined();
  });

  it("rejects summit dates outside the selected year", () => {
    expect(validateSummitDateInYear("2025-12-31", "2026")).toBe(SUMMIT_DATE_YEAR_MISMATCH_MSG);
    expect(validateSummitDateInYear("2027-01-01", "2026")).toBe(SUMMIT_DATE_YEAR_MISMATCH_MSG);
    expect(validateSummitDateInYear("2026-06-01", "2026")).toBeNull();

    const errors = validateBasicFields({
      year: "2026",
      title: "GreenPro Summit",
      slug: "greenpro-summit",
      date: "2025-12-31",
      location: "",
      status: "active",
    });
    expect(errors["basic.date"]).toBe(SUMMIT_DATE_YEAR_MISMATCH_MSG);
  });
});

describe("summit banner validation", () => {
  it("requires a banner image for every added banner row", () => {
    const data = emptySummit();
    data.banners = [
      {
        id: "filled",
        sortOrder: 0,
        title: "",
        subtitle: "",
        imageUrl: "/banner.jpg",
      },
      {
        id: "empty-slot",
        sortOrder: 1,
        title: "",
        subtitle: "",
        imageUrl: "",
      },
    ];

    const errors = validateSummitSection("banners", data);
    expect(errors["banner.empty-slot.image"]).toBe("Banner image is required.");
    expect(errors["banner.filled.image"]).toBeUndefined();
  });
});

describe("summit speaker validation", () => {
  it("requires all speaker fields for every added speaker row", () => {
    const data = emptySummit();
    data.speakers = [
      {
        id: "empty-slot",
        sortOrder: 0,
        name: "",
        sub: "",
        keyPoint: "",
        tags: [],
        imageUrl: "",
      },
    ];

    const errors = validateSummitSection("speakers", data);
    expect(errors["speaker.empty-slot.image"]).toBe("Speaker photo is required.");
    expect(errors["speaker.empty-slot.name"]).toBe("Speaker name is required.");
    expect(errors["speaker.empty-slot.sub"]).toBe("Sub heading is required.");
    expect(errors["speaker.empty-slot.keyPoints"]).toBe("Key points are required.");
    expect(errors["speaker.empty-slot.tags"]).toBe("Tags are required.");
  });

  it("rejects key points longer than 75 characters", () => {
    const data = emptySummit();
    data.speakers = [
      {
        id: "speaker-1",
        sortOrder: 0,
        name: "Jane Doe",
        sub: "CEO",
        keyPoint: "a".repeat(76),
        tags: ["Sustainability"],
        imageUrl: "https://example.com/photo.jpg",
      },
    ];

    const errors = validateSummitSection("speakers", data);
    expect(errors["speaker.speaker-1.keyPoints"]).toBe("Maximum 75 characters are allowed.");
  });
});

describe("summit sponsor validation", () => {
  it("requires all sponsor fields for every added sponsor row", () => {
    const data = emptySummit();
    data.sponsorsTitle = "";
    data.sponsors = [
      {
        id: "empty-slot",
        sortOrder: 0,
        name: "",
        tier: "",
        logoUrl: "",
      },
    ];

    const errors = validateSummitSection("sponsors", data);
    expect(errors["sponsors.title"]).toBe("Section title is required when sponsors are added.");
    expect(errors["sponsor.empty-slot.logo"]).toBe("Sponsor logo is required.");
    expect(errors["sponsor.empty-slot.name"]).toBe("Sponsor name is required.");
    expect(errors["sponsor.empty-slot.tier"]).toBe("Tier is required.");
  });
});

describe("summit focused area and event outcomes validation", () => {
  it("requires text for every added focus area row", () => {
    const data = emptySummit();
    data.areaPoints = [
      { id: "filled", sortOrder: 0, text: "Sustainable materials" },
      { id: "empty-slot", sortOrder: 1, text: "" },
    ];

    const errors = validateSummitSection("focused-area", data);
    expect(errors["focus-area.empty-slot.text"]).toBe("Focus area is required.");
    expect(errors["focus-area.filled.text"]).toBeUndefined();
  });

  it("requires text for every added event outcome row", () => {
    const data = emptySummit();
    data.eventOutcomes = [
      { id: "filled", sortOrder: 0, text: "Industry collaboration" },
      { id: "empty-slot", sortOrder: 1, text: "" },
    ];

    const errors = validateSummitSection("event-outcomes", data);
    expect(errors["event-outcome.empty-slot.text"]).toBe("Event outcome is required.");
    expect(errors["event-outcome.filled.text"]).toBeUndefined();
  });
});

describe("summit highlights validation", () => {
  it("requires text for every added highlight row", () => {
    const data = emptySummit();
    data.highlights = [
      { id: "filled", sortOrder: 0, text: "Keynote speakers" },
      { id: "empty-slot", sortOrder: 1, text: "" },
    ];

    const errors = validateSummitSection("highlights", data);
    expect(errors["highlight.empty-slot.text"]).toBe("Highlight is required.");
    expect(errors["highlight.filled.text"]).toBeUndefined();
  });
});

describe("summit bounded text validation", () => {
  it("enforces 3 to 75 characters for title-like fields", () => {
    expect(validateSummitBoundedText("")).toBeNull();
    expect(validateSummitBoundedText("ab")).toBe(SUMMIT_TITLE_MIN_MSG);
    expect(validateSummitBoundedText("abc")).toBeNull();
    expect(validateSummitBoundedText("a".repeat(75))).toBeNull();
    expect(validateSummitBoundedText("a".repeat(76))).toBe("Maximum 75 characters are allowed.");
  });

  it("requires section titles on bullet tabs", () => {
    const data = emptySummit();
    data.highlightsTitle = "ab";
    data.highlights = [{ id: "one", sortOrder: 0, text: "Valid highlight" }];

    const errors = validateSummitSection("highlights", data);
    expect(errors["highlights.title"]).toBe(SUMMIT_TITLE_MIN_MSG);
    expect(errors["highlight.one.text"]).toBeUndefined();
  });
});

describe("summit pdf validation", () => {
  it("requires title and file for every added download row", () => {
    const data = emptySummit();
    data.buildingsPdfs = [
      {
        id: "filled",
        sortOrder: 0,
        title: "Annual Report",
        fileUrl: "/report.pdf",
        fileName: "report.pdf",
      },
      {
        id: "empty-slot",
        sortOrder: 1,
        title: "",
        fileUrl: "",
        fileName: "",
      },
    ];

    const errors = validateSummitSection("pdfs", data);
    expect(errors["pdf.buildings.empty-slot.title"]).toBe("PDF title is required.");
    expect(errors["pdf.buildings.empty-slot.file"]).toBe("PDF file is required.");
    expect(errors["pdf.buildings.filled.title"]).toBeUndefined();
    expect(errors["pdf.buildings.filled.file"]).toBeUndefined();
  });
});

describe("applySummitSectionFromBaseline", () => {
  it("discards unsaved basic edits while keeping other sections and id", () => {
    const baseline = emptySummit();
    baseline.id = "summit-1";
    baseline.basic.title = "Saved Title";

    const draft = { ...baseline, basic: { ...baseline.basic, title: "Unsaved Title" } };
    const restored = applySummitSectionFromBaseline(draft, baseline, "basic");

    expect(restored.basic.title).toBe("Saved Title");
    expect(restored.id).toBe("summit-1");
  });

  it("restores empty defaults for a new summit when basic was never saved", () => {
    const baseline = emptySummit();
    const draft = {
      ...baseline,
      basic: {
        ...baseline.basic,
        year: "2026",
        title: "Draft Summit",
        slug: "draft-summit",
      },
    };

    const restored = applySummitSectionFromBaseline(draft, baseline, "basic");

    expect(restored.basic.year).toBe("");
    expect(restored.basic.title).toBe("");
    expect(restored.basic.slug).toBe("");
  });

  it("reloads the destination tab from baseline when switching tabs", () => {
    const baseline = emptySummit();
    baseline.speakers = [
      {
        id: "speaker-1",
        sortOrder: 0,
        name: "Saved Speaker",
        sub: "CEO",
        keyPoint: "Saved point",
        tags: ["Tag"],
        imageUrl: "",
      },
    ];

    const draft = {
      ...baseline,
      speakers: [
        {
          id: "speaker-1",
          sortOrder: 0,
          name: "Unsaved Speaker",
          sub: "CTO",
          keyPoint: "Draft point",
          tags: ["Draft"],
          imageUrl: "",
        },
      ],
      basic: { ...baseline.basic, title: "Draft title" },
    };

    const restored = discardSummitTabDrafts(draft, baseline, "basic", "speakers");

    expect(restored.basic.title).toBe("");
    expect(restored.speakers[0]?.name).toBe("Saved Speaker");
  });
});
