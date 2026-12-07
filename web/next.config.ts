import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PostHog through a first-party path, so fewer ad blockers drop it.
  // The static and array rules must come before the catch-all.
  async rewrites() {
    return [
      {
        source: "/ph/static/:path*",
        destination: "https://us-assets.i.posthog.com/static/:path*",
      },
      {
        source: "/ph/array/:path*",
        destination: "https://us-assets.i.posthog.com/array/:path*",
      },
      { source: "/ph/:path*", destination: "https://us.i.posthog.com/:path*" },
    ];
  },
  // PostHog's endpoints end in a slash, such as /ph/e/.
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
