import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Loaded only on servers with Redis/queues; keep them out of the bundle (bullmq has optional peers).
  serverExternalPackages: ["bullmq", "ioredis", "@prisma/client"],
  poweredByHeader: false,
};

export default nextConfig;
