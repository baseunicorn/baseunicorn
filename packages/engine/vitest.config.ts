import { defineConfig, mergeConfig } from "vitest/config";
import base from "../../vitest.shared.ts";

// Engine tests share one Postgres database and truncate it, so files run one at a time.
export default mergeConfig(base, defineConfig({ test: { fileParallelism: false } }));
