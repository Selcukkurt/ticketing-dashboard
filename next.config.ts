import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Disable Turbopack for stability (can be re-enabled if needed)
  // experimental: {
  //   turbo: false,
  // },
  
  // Optimize dev performance
  reactStrictMode: true,
  
  // Reduce build output noise
  logging: {
    fetches: {
      fullUrl: false,
    },
  },
};

export default nextConfig;
