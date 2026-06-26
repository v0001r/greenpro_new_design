import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  getPublicApiBaseUrl: vi.fn(() => "/admin/api"),
}));

import { buildStandardFileViewUrl, normalizeStandardUploadPath } from "./standardFileUrl";

describe("normalizeStandardUploadPath", () => {
  it("maps standards/ folder paths under uploads", () => {
    expect(normalizeStandardUploadPath("standards/doc.pdf")).toBe(
      "/uploads/standards/doc.pdf"
    );
  });

  it("maps API file_url paths", () => {
    expect(normalizeStandardUploadPath("/uploads/standards/doc.pdf")).toBe(
      "/uploads/standards/doc.pdf"
    );
  });

  it("encodes path segments", () => {
    expect(normalizeStandardUploadPath("standards/my file.pdf")).toBe(
      "/uploads/standards/my%20file.pdf"
    );
  });
});

describe("buildStandardFileViewUrl", () => {
  beforeEach(() => {
    vi.stubGlobal("window", { location: { origin: "http://localhost:3004" } });
  });

  it("uses current admin origin and /admin/uploads rewrite path", () => {
    expect(buildStandardFileViewUrl("/uploads/standards/a.pdf")).toBe(
      "http://localhost:3004/admin/uploads/standards/a.pdf"
    );
    expect(buildStandardFileViewUrl("standards/a.pdf")).toBe(
      "http://localhost:3004/admin/uploads/standards/a.pdf"
    );
  });

  it("passes through absolute URLs", () => {
    expect(buildStandardFileViewUrl("https://cdn.example.com/uploads/a.pdf")).toBe(
      "https://cdn.example.com/uploads/a.pdf"
    );
  });
});
