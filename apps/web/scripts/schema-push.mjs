#!/usr/bin/env node
// Runs before `next build`. On a Vercel *production* build only, applies the Prisma schema to the production
// database with `prisma db push` (never `migrate`, CLAUDE.md rule 1), so new code never serves traffic against
// an old schema. Never passes --accept-data-loss: a change that would drop or alter data makes the push fail,
// which fails the build, and Vercel keeps serving the previous deployment.
// Preview, Development, local and CI builds skip it (on Vercel, Preview shares the production database).
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/**
 * Pure decision: what should this build do?
 * @param {Record<string, string | undefined>} env
 * @returns {{ action: "skip", reason: string } | { action: "fail", reason: string } | { action: "push", url: string, urlName: string }}
 */
export function decideSchemaPush(env) {
  if (env.VERCEL_ENV !== "production") {
    return { action: "skip", reason: `not a Vercel production build (VERCEL_ENV=${env.VERCEL_ENV || "unset"})` };
  }
  if (env.DATABASE_URL_UNPOOLED) return { action: "push", url: env.DATABASE_URL_UNPOOLED, urlName: "DATABASE_URL_UNPOOLED" };
  if (env.DATABASE_URL) return { action: "push", url: env.DATABASE_URL, urlName: "DATABASE_URL" };
  return { action: "fail", reason: "production build but neither DATABASE_URL_UNPOOLED nor DATABASE_URL is set" };
}

/** True when Prisma refused the push because it would lose data. */
export function isDataLossRefusal(output) {
  return /data loss|accept-data-loss/i.test(output);
}

function main() {
  const decision = decideSchemaPush(process.env);
  if (decision.action === "skip") {
    console.log(`[schema-push] skipped: ${decision.reason}.`);
    return 0;
  }
  if (decision.action === "fail") {
    console.error(`[schema-push] FAILED: ${decision.reason}. Deploy stopped; the previous deployment keeps serving.`);
    return 1;
  }

  const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
  const prisma = resolve(root, "packages/core/node_modules/.bin/prisma");
  const schema = resolve(root, "packages/core/prisma/schema.prisma");
  console.log(`[schema-push] production build: applying the schema with prisma db push (using ${decision.urlName}).`);
  const result = spawnSync(prisma, ["db", "push", "--skip-generate", "--schema", schema], {
    env: { ...process.env, DATABASE_URL: decision.url },
    encoding: "utf8",
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.error || result.status !== 0) {
    const output = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
    const reason = result.error
      ? `could not run prisma (${result.error.message})`
      : isDataLossRefusal(output)
        ? "this schema change would drop or alter existing data, so it was NOT applied. Apply it by hand after a read-only `prisma migrate diff` (docs/DEPLOY.md)"
        : "prisma db push failed (see the output above)";
    console.error(`[schema-push] FAILED: ${reason}. Deploy stopped; the previous deployment keeps serving.`);
    return 1;
  }
  console.log("[schema-push] done: the production database matches the schema.");
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = main();
}
