import { randomBytes } from "node:crypto";
import { rm } from "node:fs/promises";
import path from "node:path";

const TTL_MS = 15 * 60 * 1000;

type ExportEntry = {
  filePath: string;
  downloadFilename: string;
  createdAt: number;
};

const exportsByToken = new Map<string, ExportEntry>();

async function removeExportFile(filePath: string) {
  const parentDir = path.dirname(filePath);
  await rm(parentDir, { recursive: true, force: true }).catch(() => undefined);
}

function pruneExpired() {
  const now = Date.now();
  for (const [token, entry] of exportsByToken.entries()) {
    if (now - entry.createdAt > TTL_MS) {
      exportsByToken.delete(token);
      void removeExportFile(entry.filePath);
    }
  }
}

export function generateSupportBookingExportToken() {
  return randomBytes(32).toString("hex");
}

export function registerSupportBookingExport(
  token: string,
  payload: Pick<ExportEntry, "filePath" | "downloadFilename">
) {
  pruneExpired();
  exportsByToken.set(token, {
    ...payload,
    createdAt: Date.now(),
  });
}

export async function consumeSupportBookingExport(
  token: string
): Promise<{ filePath: string; downloadFilename: string } | null> {
  pruneExpired();
  const entry = exportsByToken.get(token);
  if (!entry) {
    return null;
  }
  if (Date.now() - entry.createdAt > TTL_MS) {
    exportsByToken.delete(token);
    await removeExportFile(entry.filePath);
    return null;
  }
  exportsByToken.delete(token);
  return { filePath: entry.filePath, downloadFilename: entry.downloadFilename };
}
