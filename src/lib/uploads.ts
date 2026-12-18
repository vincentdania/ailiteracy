import { createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { FilePurpose } from "@prisma/client";
import { db } from "@/lib/db";

/**
 * Uploaded files live on disk under UPLOAD_DIR (a Docker volume in production),
 * never under public/. They are served only through /api/files/[id], which
 * checks who is asking.
 */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_SUBMISSION_BYTES = 40 * 1024 * 1024;

type Kind = { mime: string; extensions: string[]; check: (bytes: Buffer) => boolean; inline: boolean };

const startsWith = (bytes: Buffer, signature: number[], offset = 0) => signature.every((value, index) => bytes[offset + index] === value);
const isText = (bytes: Buffer) => {
  if (bytes.includes(0)) return false;
  try { new TextDecoder("utf-8", { fatal: true }).decode(bytes); return true; } catch { return false; }
};

/** What students and staff may upload, identified by content, not by the name or the browser's claim. */
const KINDS: Kind[] = [
  { mime: "image/png", extensions: [".png"], check: (b) => startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), inline: true },
  { mime: "image/jpeg", extensions: [".jpg", ".jpeg"], check: (b) => startsWith(b, [0xff, 0xd8, 0xff]), inline: true },
  { mime: "image/webp", extensions: [".webp"], check: (b) => startsWith(b, [0x52, 0x49, 0x46, 0x46]) && startsWith(b, [0x57, 0x45, 0x42, 0x50], 8), inline: true },
  { mime: "application/pdf", extensions: [".pdf"], check: (b) => startsWith(b, [0x25, 0x50, 0x44, 0x46, 0x2d]), inline: false },
  { mime: "application/zip", extensions: [".zip"], check: (b) => startsWith(b, [0x50, 0x4b, 0x03, 0x04]) || startsWith(b, [0x50, 0x4b, 0x05, 0x06]), inline: false },
  { mime: "text/markdown", extensions: [".md", ".markdown"], check: isText, inline: false },
  { mime: "text/plain", extensions: [".txt"], check: isText, inline: false },
];

export const ACCEPT_ATTRIBUTE = KINDS.flatMap((kind) => kind.extensions).join(",");
export const ACCEPTED_LABEL = "PNG, JPG, WebP, PDF, ZIP, Markdown or text";

export class UploadError extends Error {}

export function uploadRoot() {
  return path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), ".uploads"));
}

/** Cleans a user-supplied file name for display and download headers. */
export function safeFileName(name: string) {
  const base = path.basename(name.replace(/\\/g, "/")).normalize("NFC");
  const cleaned = base.replace(/[^\p{L}\p{N}._ -]+/gu, "_").replace(/^[.\s]+/, "").slice(0, 120).trim();
  return cleaned || "file";
}

export function identifyFile(name: string, bytes: Buffer) {
  const extension = path.extname(name).toLowerCase();
  const kind = KINDS.find((candidate) => candidate.extensions.includes(extension));
  if (!kind) throw new UploadError(`"${safeFileName(name)}" is not an accepted file type. Use ${ACCEPTED_LABEL}.`);
  if (!kind.check(bytes)) throw new UploadError(`"${safeFileName(name)}" does not look like a real ${extension.slice(1).toUpperCase()} file.`);
  return kind;
}

export function isInlineMime(mime: string) {
  return KINDS.some((kind) => kind.mime === mime && kind.inline);
}

/** Validates and stores one file, returning its FileUpload row. */
export async function storeUpload(file: File, options: { ownerId: string; purpose: FilePurpose }) {
  if (file.size === 0) throw new UploadError(`"${safeFileName(file.name)}" is empty.`);
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError(`"${safeFileName(file.name)}" is larger than 10 MB.`);
  const bytes = Buffer.from(await file.arrayBuffer());
  const kind = identifyFile(file.name, bytes);
  const now = new Date();
  const storageKey = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomBytes(16).toString("hex")}`;
  const fullPath = path.join(uploadRoot(), storageKey);
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, bytes, { flag: "wx", mode: 0o640 });
  try {
    return await db.fileUpload.create({
      data: { ownerId: options.ownerId, purpose: options.purpose, storageKey, originalName: safeFileName(file.name), mimeType: kind.mime, sizeBytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") },
    });
  } catch (error) {
    await rm(fullPath, { force: true });
    throw error;
  }
}

export async function readUpload(storageKey: string) {
  const root = uploadRoot();
  const fullPath = path.resolve(root, storageKey);
  if (!fullPath.startsWith(root + path.sep)) throw new Error("Invalid storage key");
  return readFile(fullPath);
}

export async function deleteUploadFile(storageKey: string) {
  const root = uploadRoot();
  const fullPath = path.resolve(root, storageKey);
  if (fullPath.startsWith(root + path.sep)) await rm(fullPath, { force: true });
}
