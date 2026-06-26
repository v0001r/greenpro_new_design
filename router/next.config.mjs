/** @type {import('next').NextConfig} */
const adminOrigin = (process.env.ADMIN_ORIGIN ?? "https://admin-nine-beta-48.vercel.app").replace(
  /\/+$/,
  ""
);
const vendorOrigin = (process.env.VENDOR_ORIGIN ?? "https://vendor-five-zeta.vercel.app").replace(
  /\/+$/,
  ""
);

export default {
  reactStrictMode: true,
  async rewrites() {
    return [
      { source: "/admin", destination: `${adminOrigin}/admin` },
      { source: "/admin/:path*", destination: `${adminOrigin}/admin/:path*` },
      { source: "/vendor", destination: `${vendorOrigin}/vendor` },
      { source: "/vendor/:path*", destination: `${vendorOrigin}/vendor/:path*` },
    ];
  },
};
