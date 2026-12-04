import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@nigrani24x7/shared"],
  poweredByHeader: false,
  compress: true,
};

export default nextConfig;
