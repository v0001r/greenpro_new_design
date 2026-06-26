/** Trigger a file download in the browser without relying on `xlsx` writeFile. */
export function downloadBlobInBrowser(blob: Blob, fileName: string): void {
  if (typeof window === "undefined") {
    throw new Error("Download is only available in the browser");
  }

  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = "noopener";
  anchor.setAttribute("data-admin-lock-exempt", "true");
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.dispatchEvent(
    new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      view: window,
    })
  );
  anchor.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(url), 60_000);
}
