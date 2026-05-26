import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: '/billing',
        destination: '/admin/billing',
        permanent: true,
      },
      {
        source: '/super-admin/:path*',
        destination: '/admin/super-admin/:path*',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
