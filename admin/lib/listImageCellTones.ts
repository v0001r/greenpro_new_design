export const listImageAvatarTones = [
  { bg: "#D1FAE5", text: "#0F766E" },
  { bg: "#FFEDD5", text: "#C2410C" },
  { bg: "#E2E8F0", text: "#475569" },
  { bg: "#ECFCCB", text: "#4D7C0F" },
  { bg: "#DBEAFE", text: "#1D4ED8" },
  { bg: "#FCE7F3", text: "#BE185D" },
  { bg: "#EDE9FE", text: "#6D28D9" },
  { bg: "#FEF3C7", text: "#B45309" },
] as const;

export function toneIndexFromName(name: string): number {
  const normalized = name.trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return hash % listImageAvatarTones.length;
}

export function getListImageTone(name: string) {
  return listImageAvatarTones[toneIndexFromName(name)];
}
