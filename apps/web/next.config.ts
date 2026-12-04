import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone server bundle: used by the Docker image and bundled into the desktop app (ARCHITECTURE §10).
  output: "standalone",
  // Trace files from the monorepo root so workspace packages (packages/core, Prisma engines) are included.
  outputFileTracingRoot: path.join(__dirname, "../.."),
  transpilePackages: ["@baseunicorn/core", "@baseunicorn/connectors", "@baseunicorn/engine"],
  serverExternalPackages: ["@prisma/client", ".prisma/client"],
  poweredByHeader: false,
};

export default nextConfig;
