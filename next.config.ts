import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Mock.er has no server side, so the build is plain files in `out/` that any host can serve.
  // Headers cannot be set here for the same reason: see public/_headers.
  output: 'export',
};

export default nextConfig;
