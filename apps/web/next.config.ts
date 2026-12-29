import type { NextConfig } from "next";

function getDevOrigin(url: string | undefined) {
  if (!url) {
    return null;
  }

  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

const allowedDevOrigins = [
  "localhost:3000",
  "localhost:3001",
  getDevOrigin(process.env.NEXT_PUBLIC_WEB_URL),
  getDevOrigin(process.env.NEXT_PUBLIC_ADMIN_URL)
].filter((origin): origin is string => Boolean(origin));

const nextConfig: NextConfig = {
  allowedDevOrigins,
  transpilePackages: ["@mengbi/shared", "@mengbi/ui"]
};

export default nextConfig;
