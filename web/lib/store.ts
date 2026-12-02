/**
 * Kit storage. With DATABASE_URL, kits live in Postgres. Without it (a preview deploy), a kit id is the
 * founder's input encoded in the URL ("s_…"): the deterministic engine regenerates the same kit on view.
 */
import { randomBytes } from "node:crypto";
import { db, hasDb } from "./db";
import { kitTitle } from "./kit/generate";
import { KitInput, KitSection, type KitStatus } from "./schemas";
import { z } from "zod";

export type StoredKit = {
  id: string;
  shareSlug: string;
  input: KitInput;
  title: string;
  sections: KitSection[];
  status: KitStatus;
  stateless: boolean;
  userId: string | null;
  createdAt: Date;
};

const b64url = {
  enc: (s: string) => Buffer.from(s, "utf8").toString("base64url"),
  dec: (s: string) => Buffer.from(s, "base64url").toString("utf8"),
};

/** Strip empty values so stateless URLs stay short. */
function compact(input: KitInput) {
  return JSON.parse(JSON.stringify(input, (_k, v) => (v === "" || (Array.isArray(v) && v.length === 0) ? undefined : v)));
}

export async function createKit(input: KitInput, userId: string | null): Promise<StoredKit> {
  const title = kitTitle(input).slice(0, 160);
  if (!hasDb()) {
    const id = "s_" + b64url.enc(JSON.stringify(compact(input)));
    return { id, shareSlug: id, input, title, sections: [], status: "queued", stateless: true, userId: null, createdAt: new Date() };
  }
  const shareSlug = randomBytes(6).toString("base64url");
  const kit = await db().kit.create({
    data: { path: input.path, country: input.country, category: input.category, title, input, shareSlug, userId },
  });
  return toStored(kit);
}

function toStored(kit: { id: string; shareSlug: string; input: unknown; title: string; sections: unknown; status: string; userId: string | null; createdAt: Date }): StoredKit {
  return {
    id: kit.id,
    shareSlug: kit.shareSlug,
    input: KitInput.parse(kit.input),
    title: kit.title,
    sections: z.array(KitSection).catch([]).parse(kit.sections),
    status: kit.status as KitStatus,
    stateless: false,
    userId: kit.userId,
    createdAt: kit.createdAt,
  };
}

/** Accepts a kit id, a share slug, or a stateless "s_" id. */
export async function getKit(idOrSlug: string): Promise<StoredKit | null> {
  if (idOrSlug.startsWith("s_")) {
    try {
      const input = KitInput.parse(JSON.parse(b64url.dec(idOrSlug.slice(2))));
      return { id: idOrSlug, shareSlug: idOrSlug, input, title: kitTitle(input), sections: [], status: "queued", stateless: true, userId: null, createdAt: new Date() };
    } catch {
      return null;
    }
  }
  if (!hasDb()) return null;
  const kit = await db().kit.findFirst({ where: { OR: [{ id: idOrSlug }, { shareSlug: idOrSlug }] } });
  return kit ? toStored(kit) : null;
}

/** Atomically claim a queued kit for generation. Returns false if someone else is generating it. */
export async function claimForGeneration(id: string): Promise<boolean> {
  // A "generating" kit that hasn't been touched for 2 minutes is treated as abandoned (e.g. a timed-out function).
  const stale = new Date(Date.now() - 120_000);
  const res = await db().kit.updateMany({
    where: { id, OR: [{ status: "queued" }, { status: "generating", updatedAt: { lt: stale } }] },
    data: { status: "generating" },
  });
  return res.count === 1;
}

export async function saveSections(id: string, sections: KitSection[], status?: KitStatus, error?: string) {
  await db().kit.update({ where: { id }, data: { sections: sections as unknown as object[], ...(status ? { status } : {}), ...(error ? { error } : {}) } });
}

export async function claimKit(id: string, userId: string) {
  await db().kit.updateMany({ where: { id, userId: null }, data: { userId } });
}
