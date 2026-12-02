/**
 * Optional BullMQ queue for kit generation (docker-compose / self-host). When REDIS_URL is not set
 * (e.g. on Vercel), the stream route generates the kit inline instead.
 */
import { Queue } from "bullmq";
import IORedis from "ioredis";
import { hasDb } from "./db";

export const KIT_QUEUE = "kit-generation";
export const queueEnabled = () => Boolean(process.env.REDIS_URL) && hasDb() && process.env.KIT_QUEUE !== "inline";

let queue: Queue | null = null;
export function redis() {
  return new IORedis(process.env.REDIS_URL!, { maxRetriesPerRequest: null });
}
export function kitQueue() {
  if (!queue) queue = new Queue(KIT_QUEUE, { connection: redis() });
  return queue;
}
export async function enqueueKit(kitId: string) {
  await kitQueue().add("generate", { kitId }, { jobId: kitId, attempts: 2, removeOnComplete: 1000, removeOnFail: 1000 });
}
