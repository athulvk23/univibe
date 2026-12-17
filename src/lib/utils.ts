export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}
export function list(json: string | null | undefined): string[] {
  try { const v = JSON.parse(json || "[]"); return Array.isArray(v) ? v.map(String) : []; } catch { return []; }
}
export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
}
export function toDate(sqlTs: string) {
  return new Date(sqlTs.includes("T") ? sqlTs : sqlTs.replace(" ", "T") + "Z");
}
export function timeAgo(sqlTs: string) {
  const s = Math.max(1, Math.floor((Date.now() - toDate(sqlTs).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24); if (d < 7) return `${d}d ago`;
  return toDate(sqlTs).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
export function yearLabel(y: number) {
  return ["", "1st year", "2nd year", "3rd year", "4th year", "5th year", "6th year"][y] ?? `Year ${y}`;
}
