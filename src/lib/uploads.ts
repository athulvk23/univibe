import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.join(path.dirname(process.env.DATABASE_PATH || path.join(process.cwd(), "data", "x")), "uploads");
const SIGS: [string, string, number[]][] = [
  ["image/jpeg", "jpg", [0xff, 0xd8, 0xff]],
  ["image/png", "png", [0x89, 0x50, 0x4e, 0x47]],
  ["image/webp", "webp", [0x52, 0x49, 0x46, 0x46]],
  ["application/pdf", "pdf", [0x25, 0x50, 0x44, 0x46]],
];
export const MIME: Record<string, string> = Object.fromEntries(SIGS.map(([m, e]) => [e, m]));

/** Validates by file signature (not the client-supplied type) and stores outside /public. */
export async function saveUpload(file: File, kind: "avatars" | "ids", allowPdf: boolean): Promise<string | { error: string }> {
  if (!file || file.size === 0) return { error: "Choose a file to upload." };
  if (file.size > 3 * 1024 * 1024) return { error: "File must be 3 MB or smaller." };
  const buf = Buffer.from(await file.arrayBuffer());
  const match = SIGS.find(([m, , sig]) => sig.every((b, i) => buf[i] === b) && (allowPdf || m !== "application/pdf"));
  if (!match) return { error: allowPdf ? "Upload a JPG, PNG, WEBP or PDF." : "Upload a JPG, PNG or WEBP image." };
  const rel = path.join(kind, `${crypto.randomUUID()}.${match[1]}`);
  fs.mkdirSync(path.join(ROOT, kind), { recursive: true });
  fs.writeFileSync(path.join(ROOT, rel), buf);
  return rel;
}
export function readUpload(rel: string) {
  const full = path.resolve(ROOT, rel);
  if (!full.startsWith(path.resolve(ROOT)) || !fs.existsSync(full)) return null;
  return { data: fs.readFileSync(full), type: MIME[path.extname(full).slice(1)] ?? "application/octet-stream" };
}
export function removeUpload(rel: string | null) {
  if (!rel) return;
  const full = path.resolve(ROOT, rel);
  if (full.startsWith(path.resolve(ROOT))) fs.rmSync(full, { force: true });
}
