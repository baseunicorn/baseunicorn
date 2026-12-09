/**
 * The loop saves a turn's progress (Run.pending index + results) before each call, not only when it parks, so a run
 * resumed after a crash starts after the last finished call instead of repeating the whole turn.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { db } from "@baseunicorn/core/db";
import { defineTool, makeRegistry } from "@baseunicorn/core/tools";
import { hasTestDb, resetDb } from "./db";
import { deps, effects, makeBrand, makeTask, resetEffects, testRegistry } from "./fixtures";
import { calls, ScriptedModel, say } from "../src/model";
import { runTask } from "../src/loop";

const seen: { index: number; results: number }[] = [];
const peek = defineTool({
  name: "test_peek",
  description: "Reads the run's saved progress (test only).",
  input: z.object({}),
  risk: "read",
  summarize: () => "peek",
  run: async (_i, ctx) => {
    const p = (await db().run.findUniqueOrThrow({ where: { id: ctx.runId! } })).pending as { index: number; results: unknown[] };
    seen.push({ index: p.index, results: p.results.length });
    return { ok: true };
  },
});
const reg = makeRegistry([...testRegistry.values(), peek]);

describe.skipIf(!hasTestDb)("turn checkpoint", () => {
  beforeEach(async () => {
    await resetDb();
    resetEffects();
    seen.length = 0;
  });

  it("saves progress after every call of a turn", async () => {
    const { brand, agents } = await makeBrand({ approvalThresholdMinor: 1_000_000 }); // the small internal write runs without asking
    await db().agent.update({ where: { id: agents["ops-lead"].id }, data: { tools: ["get_brand", "test_discount", "test_peek"] } });
    const task = await makeTask(brand.id, agents["ops-lead"].id);
    const model = new ScriptedModel([calls([{ name: "get_brand", input: {} }, { name: "test_discount", input: { amount: 1 } }, { name: "test_peek", input: {} }]), say("done")]);
    expect((await runTask(task.id, deps(model, { tools: reg }).d)).status).toBe("done");
    expect(seen).toEqual([{ index: 2, results: 2 }]); // before the 3rd call, the first two results were already saved
    expect(effects.discounts).toEqual([1]);
  });
});
