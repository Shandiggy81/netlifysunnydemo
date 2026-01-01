import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  typedRoutes: true,
  env: {
    TZ: "Australia/Melbourne",
  },
};

export default nextConfig;
