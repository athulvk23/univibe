import crypto from "node:crypto";
import { get, run } from "./db";

const SIGS: [string, string, number[]][] = [
  ["image/jpeg", "jpg", [0xff, 0xd8, 0xff]],
  ["image/png", "png", [0x89, 0x50, 0x4e, 0x47]],
  ["image/webp", "webp", [0x52, 0x49, 0x46, 0x46]],
  ["application/pdf", "pdf", [0x25, 0x50, 0x44, 0x46]],
];

/** Validates by file signature (not the client-supplied type) and stores the bytes in Postgres (table `files`),
 *  never in a public bucket. Served only through authorised route handlers. */
export async function saveUpload(file: File, kind: "avatars" | "ids", allowPdf: boolean): Promise<string | { error: string }> {
  if (!file || typeof file === "string" || file.size === 0) return { error: "Choose a file to upload." };
  if (file.size > 3 * 1024 * 1024) return { error: "File must be 3 MB or smaller." };
  const buf = Buffer.from(await file.arrayBuffer());
  const match = SIGS.find(([m, , sig]) => sig.every((b, i) => buf[i] === b) && (allowPdf || m !== "application/pdf"));
  if (!match) return { error: allowPdf ? "Upload a JPG, PNG, WEBP or PDF." : "Upload a JPG, PNG or WEBP image." };
  const path = `${kind}/${crypto.randomUUID()}.${match[1]}`;
  await run("INSERT INTO files (path, mime, data) VALUES (?,?,?)", path, match[0], buf);
  return path;
}
export async function readUpload(path: string) {
  const f = await get<{ mime: string; data: Buffer }>("SELECT mime, data FROM files WHERE path = ?", path);
  return f ? { data: f.data, type: f.mime } : null;
}
export async function removeUpload(path: string | null) {
  if (path) await run("DELETE FROM files WHERE path = ?", path);
}
