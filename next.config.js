/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,

  async headers() {
    // Security-first defaults. The CRM is an internal admin tool and must never
    // be indexed or framed by third parties.
    const securityHeaders = [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ];
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/_next/static/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },

  experimental: {
    optimizePackageImports: ['lucide-react'],
  },

  webpack(config) {
    // Optional runtime deps loaded via require() in some environments — mark as
    // externals so webpack doesn't fail on missing optional modules.
    config.externals = [
      ...(Array.isArray(config.externals)
        ? config.externals
        : config.externals
        ? [config.externals]
        : []),
      ({ request }, callback) => {
        if (request === '@upstash/redis' || request === 'ioredis') {
          return callback(null, `commonjs ${request}`);
        }
        callback();
      },
    ];
    return config;
  },
};

module.exports = nextConfig;
