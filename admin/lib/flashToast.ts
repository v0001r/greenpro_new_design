import { toast } from "@/lib/toast";

const FLASH_TOAST_KEY = "gp_admin_flash_toast";

export type FlashToastPayload = {
  type: "success" | "error" | "info";
  message: string;
};

/** Persist a toast message across client navigation (e.g. after router.replace). */
export function setFlashToast(payload: FlashToastPayload): void {
  if (typeof window === "undefined") return;
  const message = String(payload.message ?? "").trim();
  if (!message) return;
  sessionStorage.setItem(
    FLASH_TOAST_KEY,
    JSON.stringify({ type: payload.type, message } satisfies FlashToastPayload)
  );
}

/** Show and clear a flash toast saved before navigation. */
export function consumeFlashToast(): void {
  if (typeof window === "undefined") return;
  const raw = sessionStorage.getItem(FLASH_TOAST_KEY);
  if (!raw) return;
  sessionStorage.removeItem(FLASH_TOAST_KEY);
  try {
    const payload = JSON.parse(raw) as FlashToastPayload;
    const message = String(payload.message ?? "").trim();
    if (!message) return;
    if (payload.type === "success") toast.success(message);
    else if (payload.type === "error") toast.error(message);
    else toast(message);
  } catch {
    /* ignore malformed payload */
  }
}
