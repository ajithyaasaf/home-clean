import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@home-clean/shared'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
