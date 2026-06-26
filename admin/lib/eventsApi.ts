import { api, patchMultipart, postMultipart } from "@/lib/api";

export type EventApiRow = {
  id?: string | number;
  eventName?: string;
  dateTime?: string;
  location?: string;
  is_active?: boolean | number | string;
  image?: string;
};

const EVENTS_BASE = "/admin/events";

export async function listEvents(): Promise<unknown> {
  const { data } = await api.get<unknown>(`${EVENTS_BASE}/manage/list`);
  return data;
}

export async function getEventById(id: string): Promise<unknown> {
  const { data } = await api.get<unknown>(`${EVENTS_BASE}/${encodeURIComponent(id)}`);
  return data;
}

export async function createEvent(fd: FormData): Promise<unknown> {
  const { data } = await postMultipart<unknown>(`${EVENTS_BASE}/create`, fd);
  return data;
}

export async function editEvent(id: string, fd: FormData): Promise<unknown> {
  const { data } = await patchMultipart<unknown>(`${EVENTS_BASE}/${encodeURIComponent(id)}/edit`, fd);
  return data;
}

export async function updateEventStatus(
  id: string,
  body: { status: boolean | number | string; isActive?: boolean; eventStatus?: number }
): Promise<unknown> {
  const { data } = await api.patch<unknown>(`${EVENTS_BASE}/${encodeURIComponent(id)}/status`, body);
  return data;
}

export async function deleteEvent(id: string): Promise<void> {
  await api.delete(`${EVENTS_BASE}/${encodeURIComponent(id)}`);
}
