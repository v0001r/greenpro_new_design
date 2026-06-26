/** First letter of first word + first letter of second word; single-word uses first two letters. */
export function getCategoryInitials(name: string): string {
  const words = name
    .replace(/[&/]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => /[A-Za-z0-9]/.test(w));
  if (words.length >= 2) {
    return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
  }
  if (words.length === 1) {
    const w = words[0];
    return (w.length >= 2 ? w.slice(0, 2) : w[0] ?? "").toUpperCase();
  }
  return "";
}
