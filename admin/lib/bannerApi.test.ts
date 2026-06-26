import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => {
  return {
    api: {
      post: vi.fn(),
      delete: vi.fn(),
      patch: vi.fn(),
      get: vi.fn(),
    },
    getPublicApiBaseUrl: vi.fn(() => "http://localhost:3000"),
    postMultipart: vi.fn(),
    patchMultipart: vi.fn(),
  };
});

import {
  createBanner,
  deleteBannerById,
  getPublicBanners,
  parseBannerDetailResponse,
  parseBannerListResponse,
  updateBannerById,
  updateBannerStatus,
} from "@/lib/bannerApi";
import { api, patchMultipart, postMultipart } from "@/lib/api";

function axiosLikeError(status: number): Error & { isAxiosError: true; response: { status: number } } {
  return Object.assign(new Error(`HTTP ${status}`), {
    isAxiosError: true as const,
    response: { status },
  });
}

describe("bannerApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("createBanner", () => {
    it("posts multipart to /admin/banner with required fields", async () => {
      vi.mocked(postMultipart).mockResolvedValueOnce({ data: { ok: true } });
      const image = new Blob(["x"], { type: "image/png" }) as unknown as File;

      await createBanner({
        title: "My Banner",
        description: "My Description",
        sequenceNumber: 2,
        image,
      });

      expect(postMultipart).toHaveBeenCalledTimes(1);
      const [path, formData] = vi.mocked(postMultipart).mock.calls[0];
      expect(path).toBe("/admin/banner");
      expect(formData.get("title")).toBe("My Banner");
      expect(formData.get("heading")).toBe("My Banner");
      expect(formData.get("description")).toBe("My Description");
      expect(formData.get("sequenceNumber")).toBe("2");
      expect(formData.get("image")).toBeTruthy();
    });

    it("falls back to /admin/banner/create when first endpoint returns 404", async () => {
      vi.mocked(postMultipart)
        .mockRejectedValueOnce(axiosLikeError(404))
        .mockResolvedValueOnce({ data: { ok: true } });

      await createBanner({
        heading: "Legacy Heading",
        description: "desc",
        sequenceNumber: 1,
        imageUrl: "/uploads/a.jpg",
      });

      expect(postMultipart).toHaveBeenCalledTimes(2);
      expect(vi.mocked(postMultipart).mock.calls[0][0]).toBe("/admin/banner");
      expect(vi.mocked(postMultipart).mock.calls[1][0]).toBe("/admin/banner/create");
      const [, fd] = vi.mocked(postMultipart).mock.calls[1];
      expect(fd.get("heading")).toBe("Legacy Heading");
      expect(fd.get("title")).toBe("Legacy Heading");
    });
  });

  describe("updateBannerById", () => {
    it("uses patch candidates and succeeds on next candidate after 404", async () => {
      vi.mocked(patchMultipart)
        .mockRejectedValueOnce(axiosLikeError(404))
        .mockResolvedValueOnce({ data: { ok: true } });

      await updateBannerById("abc", {
        title: "Updated",
        description: "Updated desc",
        sequenceNumber: 3,
      });

      expect(patchMultipart).toHaveBeenCalledTimes(2);
      expect(vi.mocked(patchMultipart).mock.calls[0][0]).toBe("/admin/banner/abc/edit");
      expect(vi.mocked(patchMultipart).mock.calls[1][0]).toBe("/admin/banner/edit/abc");
      const [, fd] = vi.mocked(patchMultipart).mock.calls[1];
      expect(fd.get("title")).toBe("Updated");
      expect(fd.get("heading")).toBe("Updated");
      expect(fd.get("imageUrl")).toBeNull();
    });

    it("appends imageUrl only when non-empty and no new file", async () => {
      vi.mocked(patchMultipart).mockResolvedValueOnce({ data: { ok: true } });
      await updateBannerById("x1", {
        heading: "H",
        description: "d",
        sequenceNumber: 1,
        imageUrl: "https://cdn.example.com/a.jpg",
      });
      const [, fd] = vi.mocked(patchMultipart).mock.calls[0];
      expect(fd.get("imageUrl")).toBe("https://cdn.example.com/a.jpg");
    });

    it("throws for missing id", async () => {
      await expect(
        updateBannerById("", { title: "x", description: "d", sequenceNumber: 1 })
      ).rejects.toThrow("Missing banner id");
    });
  });

  describe("deleteBannerById", () => {
    it("uses POST /admin/banner/delete first", async () => {
      vi.mocked(api.post).mockResolvedValueOnce({ data: { ok: true } });
      await deleteBannerById("id-1");
      expect(api.post).toHaveBeenCalledWith("/admin/banner/delete", { id: "id-1" });
    });

    it("falls back to DELETE /admin/banner/delete with body when post returns 404", async () => {
      vi.mocked(api.post)
        .mockRejectedValueOnce(axiosLikeError(404))
        .mockRejectedValueOnce(axiosLikeError(404));
      vi.mocked(api.delete)
        .mockRejectedValueOnce(axiosLikeError(404))
        .mockResolvedValueOnce({ data: { ok: true } });

      await deleteBannerById("id-2");

      expect(api.delete).toHaveBeenCalledWith("/admin/banner/delete", { data: { id: "id-2" } });
    });
  });

  describe("updateBannerStatus", () => {
    it("sends active/inactive status body", async () => {
      vi.mocked(api.patch).mockResolvedValueOnce({ data: {} });
      await updateBannerStatus("id-3", true);
      expect(api.patch).toHaveBeenCalledWith("/admin/banner/id-3/status", { status: "active" });
    });

    it("sends empty body when toggling without status", async () => {
      vi.mocked(api.patch).mockResolvedValueOnce({ data: {} });
      await updateBannerStatus("id-3");
      expect(api.patch).toHaveBeenCalledWith("/admin/banner/id-3/status", {});
    });
  });

  describe("parseBannerListResponse", () => {
    it("maps banner rows and preserves API order", () => {
      const rows = parseBannerListResponse({
        data: [
          { id: "a", s_no: 3, title: "A", description: "D", sequenceNumber: 2, status: "active", imageUrl: "a.jpg" },
          { id: "z", s_no: 1, title: "Z", description: "D", sequenceNumber: 1, status: "inactive", imageUrl: "/uploads/z.jpg" },
          {
            id: "b",
            s_no: 2,
            title: "B",
            description: "D",
            sequenceNumber: 2,
            status: "active",
            imageUrl: "b.jpg",
            imageSource: "binary_upload",
          },
        ],
      });

      expect(rows.map((r) => r.id)).toEqual(["a", "z", "b"]);
      expect(rows.map((r) => r.listNumber)).toEqual([3, 1, 2]);
      expect(rows[0].heading).toBe("A");
      expect(rows[0].status).toBe(true);
      expect(rows[1].imageUrl).toBe("http://localhost:3000/uploads/z.jpg");
      expect(rows[1].status).toBe(false);
      expect(rows[1].imageSource).toBe("manual_url");
      expect(rows[2].heading).toBe("B");
      expect(rows[2].imageSource).toBe("binary_upload");
    });
  });

  describe("parseBannerDetailResponse", () => {
    it("parses nested detail object from data.banner", () => {
      const row = parseBannerDetailResponse({
        data: {
          banner: {
            id: "x1",
            heading: "Legacy",
            description: "Desc",
            sequenceNumber: 9,
            is_active: true,
            image: "img.jpg",
          },
        },
      });
      expect(row?.id).toBe("x1");
      expect(row?.heading).toBe("Legacy");
      expect(row?.sequenceNumber).toBe(9);
      expect(row?.status).toBe(true);
      expect(row?.imageSource).toBe("manual_url");
    });
  });

  describe("getPublicBanners", () => {
    it("falls back through aliases and returns parsed rows", async () => {
      vi.mocked(api.get)
        .mockRejectedValueOnce(axiosLikeError(404))
        .mockResolvedValueOnce({
          data: { data: [{ id: "p1", title: "Pub", description: "D", sequenceNumber: 1, is_active: true }] },
        });

      const rows = await getPublicBanners();
      expect(api.get).toHaveBeenCalledTimes(2);
      expect(vi.mocked(api.get).mock.calls[0][0]).toBe("/website/public/banners");
      expect(vi.mocked(api.get).mock.calls[1][0]).toBe("/website/banner/list");
      expect(rows[0].id).toBe("p1");
      expect(rows[0].imageSource).toBe("manual_url");
    });
  });
});
