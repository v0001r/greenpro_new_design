import axios from "axios";
import { postMultipart, putMultipart } from "@/lib/api";

const STANDARDS_API = "/api/standards";

function shouldRetryStandardUpdate(err: unknown): boolean {
  if (!axios.isAxiosError(err)) return false;
  const status = err.response?.status ?? 0;
  // Backend supports PUT only on /api/standards/:id — do not retry 400 (validation).
  return status === 404 || status === 405 || status === 415;
}

/** PUT multipart update (backend does not implement PATCH on standards). */
export async function updateStandardMultipart(
  id: string,
  fd: FormData
): Promise<{ data: unknown }> {
  const encoded = encodeURIComponent(id);
  const paths = [
    `${STANDARDS_API}/${encoded}`,
    `${STANDARDS_API}/${encoded}/edit`,
  ];

  let lastError: unknown;
  for (const path of paths) {
    try {
      return await putMultipart<unknown>(path, fd);
    } catch (e) {
      lastError = e;
      if (!shouldRetryStandardUpdate(e)) throw e;
    }
  }
  throw lastError;
}

export async function createStandardMultipart(fd: FormData): Promise<{ data: unknown }> {
  try {
    return await postMultipart<unknown>(STANDARDS_API, fd);
  } catch (e) {
    if (!axios.isAxiosError(e) || e.response?.status !== 404) throw e;
    return postMultipart<unknown>(`${STANDARDS_API}/create`, fd);
  }
}
