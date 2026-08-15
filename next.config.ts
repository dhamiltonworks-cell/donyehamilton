import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  outputFileTracingIncludes: {
    "/api/personaos/imessage-command-center": ["./content/live-services/**/*"],
  },
};

export default nextConfig;
