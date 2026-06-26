import { describe, expect, it } from "vitest";
import { resolveClientApiUrl } from "./api";
import { resolveUploadFileUrl } from "./uploadFileUrl";

describe("resolveUploadFileUrl", () => {
  const cdn =
    "https://d1y07fjw65c2j.cloudfront.net/uploads/payments/1779241813348_GreenCo_SMTP_Issue.docx";

  it("returns full https URLs unchanged (CloudFront / CDN)", () => {
    expect(resolveUploadFileUrl(cdn)).toBe(cdn);
  });

  it("returns full http URLs unchanged", () => {
    const url = "http://cdn.example.com/file.pdf";
    expect(resolveUploadFileUrl(url)).toBe(url);
  });

  it("resolves relative upload paths via API base", () => {
    const href = resolveUploadFileUrl("/uploads/payments/proposal.pdf");
    expect(href).toContain("/uploads/payments/proposal.pdf");
    expect(href).not.toMatch(/https?:\/\/[^/]+\/https?:/);
  });

  it("unwraps leading slash before absolute URL", () => {
    expect(resolveUploadFileUrl(`/${cdn}`)).toBe(cdn);
  });

  it("fixes https:/ single-slash scheme", () => {
    const malformed = cdn.replace("https://", "https:/");
    expect(resolveUploadFileUrl(malformed)).toBe(cdn);
  });

  it("unwraps API host double-prefixed CDN URL", () => {
    const doubled = `https://gp-backend-siab.onrender.com/${cdn}`;
    expect(resolveUploadFileUrl(doubled)).toBe(cdn);
  });

  it("supports protocol-relative CDN URLs", () => {
    const rel = cdn.replace("https:", "");
    expect(resolveUploadFileUrl(rel)).toBe(cdn);
  });

  it("resolveClientApiUrl does not double-prefix CDN paths", () => {
    const doubled = `https://gp-backend-siab.onrender.com/${cdn}`;
    expect(resolveClientApiUrl(`/${cdn}`)).toBe(cdn);
    expect(resolveClientApiUrl(cdn)).toBe(cdn);
    expect(resolveClientApiUrl(doubled)).toBe(cdn);
  });
});
