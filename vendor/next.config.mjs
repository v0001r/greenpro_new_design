/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV === 'development';
const backendRaw =
  process.env.BACKEND_PROXY_TARGET ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  (isDev ? 'http://localhost:3000' : 'https://gp-backend-siab.onrender.com');
const backendOrigin = backendRaw.replace(/\/+$/, '').replace(/\/api$/i, '');

const basePath = '/vendor';

const nextConfig = {
  basePath,

  env: {
    /** Inlined for `lib/publicPath.ts` — keep aligned with `basePath` above. */
    NEXT_PUBLIC_BASE_PATH: basePath,
    /** Local dev: vendor UI on :3001; all API/auth calls go to Nest on :3000 only. */
    ...(isDev
      ? {
          NEXT_PUBLIC_API_BASE_URL: 'http://localhost:3000',
          NEXT_PUBLIC_API_URL: 'http://localhost:3000/api',
          NEXT_PUBLIC_BACKEND_ORIGIN: 'http://localhost:3000',
        }
      : {}),
  },

  distDir: isDev ? '.next-dev' : '.next',

  reactStrictMode: true,

  typescript: {
    ignoreBuildErrors: true,
  },

  eslint: {
    ignoreDuringBuilds: true,
  },

  images: {
    unoptimized: false,
    remotePatterns: [],
  },

  async rewrites() {
    return [
      { source: '/certified_products', destination: '/certified-products' },
      { source: '/certified_products/:path*', destination: '/certified-products/:path*' },
      { source: '/api/:path*', destination: `${backendOrigin}/api/:path*` },
      { source: '/renew/:path*', destination: `${backendOrigin}/renew/:path*` },
      { source: '/auth/:path*', destination: `${backendOrigin}/auth/:path*` },
      { source: '/documents/:path*', destination: `${backendOrigin}/documents/:path*` },
      { source: '/uploads/:path*', destination: `${backendOrigin}/uploads/:path*` },
      { source: `${basePath}/uploads/:path*`, destination: `${backendOrigin}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
