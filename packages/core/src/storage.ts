/**
 * File storage behind one interface: local disk (desktop, self-host) or S3-compatible (Cloud, e.g. R2).
 * Which one is chosen by `caps().storage`. The S3 driver is a stub until a feature needs it (Phase 3+).
 */
import fs from "node:fs/promises";
import path from "node:path";
import { caps } from "./runtime";

export interface Storage {
  put(key: string, body: Buffer | string, contentType?: string): Promise<{ key: string }>;
  get(key: string): Promise<Buffer | null>;
  delete(key: string): Promise<void>;
}

/** Rejects keys that would escape the storage root. */
export function safeKey(key: string): string {
  const k = key.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!k || k.split("/").some((p) => p === ".." || p === "")) throw new Error(`Invalid storage key: ${key}`);
  return k;
}

export function localStorage(root: string): Storage {
  const abs = (key: string) => path.join(root, safeKey(key));
  return {
    async put(key, body) {
      const p = abs(key);
      await fs.mkdir(path.dirname(p), { recursive: true });
      await fs.writeFile(p, body);
      return { key: safeKey(key) };
    },
    async get(key) {
      try {
        return await fs.readFile(abs(key));
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw e;
      }
    },
    async delete(key) {
      await fs.rm(abs(key), { force: true });
    },
  };
}

function s3Storage(): Storage {
  const missing = () => {
    throw new Error("S3 storage is not implemented yet. Set STORAGE_DIR and run in desktop/selfhost mode, or add the S3 driver.");
  };
  return { put: missing, get: missing, delete: missing };
}

let instance: Storage | null = null;
export function storage(): Storage {
  if (!instance) instance = caps().storage === "s3" ? s3Storage() : localStorage(process.env.STORAGE_DIR ?? path.resolve(process.cwd(), ".data", "files"));
  return instance;
}
