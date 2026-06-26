/** Must stay aligned with `basePath` in next.config.ts */
export const BASE_PATH = "/admin";

/** Public folder URLs and `next/image` src for files under `public/` when using basePath */
export function publicPath(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${BASE_PATH}${normalized}`;
}

/** Event list / detail placeholder (repo ships `public/globe.svg`; swap to `publicPath("/events.jpg")` after adding that file). */
export const EVENT_IMAGE_FALLBACK_SRC = publicPath("/globe.svg");
