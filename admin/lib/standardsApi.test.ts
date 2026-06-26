import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({
  putMultipart: vi.fn(),
  postMultipart: vi.fn(),
}));

import { updateStandardMultipart } from "./standardsApi";
import { putMultipart } from "@/lib/api";

function axiosLikeError(status: number): Error & { isAxiosError: true; response: { status: number } } {
  return Object.assign(new Error(`HTTP ${status}`), {
    isAxiosError: true as const,
    response: { status },
  });
}

describe("updateStandardMultipart", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses PUT on /api/standards/:id", async () => {
    vi.mocked(putMultipart).mockResolvedValueOnce({ data: { ok: true } });
    const fd = new FormData();
    await updateStandardMultipart("abc", fd);
    expect(putMultipart).toHaveBeenCalledTimes(1);
    expect(vi.mocked(putMultipart).mock.calls[0][0]).toBe("/api/standards/abc");
  });

  it("does not retry on 400 validation errors", async () => {
    vi.mocked(putMultipart).mockRejectedValueOnce(axiosLikeError(400));
    const fd = new FormData();
    await expect(updateStandardMultipart("abc", fd)).rejects.toMatchObject({
      response: { status: 400 },
    });
    expect(putMultipart).toHaveBeenCalledTimes(1);
  });

  it("retries alternate path only on 404", async () => {
    vi.mocked(putMultipart)
      .mockRejectedValueOnce(axiosLikeError(404))
      .mockResolvedValueOnce({ data: { ok: true } });
    const fd = new FormData();
    await updateStandardMultipart("abc", fd);
    expect(putMultipart).toHaveBeenCalledTimes(2);
    expect(vi.mocked(putMultipart).mock.calls[1][0]).toBe("/api/standards/abc/edit");
  });
});
