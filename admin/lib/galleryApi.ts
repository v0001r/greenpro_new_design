import { api, patchMultipart, postMultipart } from "@/lib/api";

export type GalleryApiRow = {
  id?: string | number;
  title?: string;
  galleryType?: string;
  description?: string;
  date?: string;
  image?: string;
  images?: unknown[];
  is_active?: boolean | number | string;
};

const GALLERY_BASE = "/admin/gallery";

export async function listGalleryItems(): Promise<unknown> {
  const { data } = await api.get<unknown>(`${GALLERY_BASE}/list`);
  return data;
}

export async function getGalleryItemById(id: string): Promise<unknown> {
  const { data } = await api.get<unknown>(`${GALLERY_BASE}/${encodeURIComponent(id)}`);
  return data;
}

export async function createGalleryItem(fd: FormData): Promise<unknown> {
  const { data } = await postMultipart<unknown>(`${GALLERY_BASE}/create`, fd);
  return data;
}

export async function editGalleryItem(id: string, fd: FormData): Promise<unknown> {
  const { data } = await patchMultipart<unknown>(`${GALLERY_BASE}/${encodeURIComponent(id)}/edit`, fd);
  return data;
}

export async function updateGalleryStatus(
  id: string,
  body: { status: "active" | "inactive" | 0 | 1 | boolean }
): Promise<unknown> {
  const { data } = await api.patch<unknown>(`${GALLERY_BASE}/${encodeURIComponent(id)}/status`, body);
  return data;
}

export async function deleteGalleryItem(id: string): Promise<void> {
  const encoded = encodeURIComponent(id);
  try {
    await api.delete(`${GALLERY_BASE}/${encoded}`);
  } catch {
    await api.delete(`${GALLERY_BASE}/${encoded}/delete`);
  }
}
