// BullMQ worker: `pnpm worker` (runs in the `worker` service in deploy/docker-compose.yml).
import { Worker } from "bullmq";
import { KIT_QUEUE, redis } from "../lib/queue";
import { runKit } from "../lib/run-kit";
import { claimForGeneration, getKit } from "../lib/store";

const worker = new Worker(
  KIT_QUEUE,
  async (job) => {
    const kit = await getKit(job.data.kitId);
    if (!kit) throw new Error(`kit ${job.data.kitId} not found`);
    if (!(await claimForGeneration(kit.id))) return { skipped: true };
    const sections = await runKit(kit);
    return { sections: sections.length };
  },
  { connection: redis(), concurrency: Number(process.env.KIT_WORKER_CONCURRENCY ?? 4) },
);
worker.on("completed", (job) => console.log(`[kit-worker] done ${job.id}`));
worker.on("failed", (job, err) => console.error(`[kit-worker] failed ${job?.id}: ${err.message}`));
console.log(`[kit-worker] listening on "${KIT_QUEUE}"`);
