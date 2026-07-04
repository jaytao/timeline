import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@timeline/shared"],
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/**" }],
  },
  // Next.js blocks dev-server requests (including the HMR websocket) from any
  // origin other than localhost by default. A bare "*" is intentionally
  // rejected by Next's matcher (it's a no-op by design), so list wildcard
  // patterns per octet to cover common private LAN ranges instead.
  allowedDevOrigins: [
    "127.0.0.1",
    "192.168.*.*",
    "10.*.*.*",
    "172.16.*.*",
    "172.17.*.*",
    "172.18.*.*",
    "172.19.*.*",
    "172.20.*.*",
    "172.21.*.*",
    "172.22.*.*",
    "172.23.*.*",
    "172.24.*.*",
    "172.25.*.*",
    "172.26.*.*",
    "172.27.*.*",
    "172.28.*.*",
    "172.29.*.*",
    "172.30.*.*",
    "172.31.*.*",
  ],
};

export default nextConfig;
