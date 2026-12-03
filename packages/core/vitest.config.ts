import { defineConfig, mergeConfig } from "vitest/config";
import base from "../../vitest.shared";

export default mergeConfig(base, defineConfig({}));
