import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Which outside places the pages may load from. Everything else is refused by the browser.
// 'unsafe-inline' for scripts is needed because Next.js puts small scripts inside the page; the other limits still apply
// (no other script hosts, no plug-ins, no framing by other sites, no changed base address, forms only post to this site).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${isDev ? "'unsafe-eval' " : ""}https://js.stripe.com https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://*.stripe.com https://www.googletagmanager.com https://*.google-analytics.com",
  "font-src 'self' data:",
  `connect-src 'self' https://*.supabase.co https://*.stripe.com https://m.stripe.network https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com${isDev ? " ws: wss:" : ""}`,
  "frame-src https://js.stripe.com https://hooks.stripe.com https://m.stripe.network https://www.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

// The photo storage address, so Next.js may resize and compress those pictures for each screen.
const photoHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
  } catch {
    return "*.supabase.co";
  }
})();

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: photoHost, pathname: "/storage/v1/object/public/**" }],
  },
  /* config options here */
  cacheComponents: true,
  // Old WordPress addresses, so links on Google and in people's bookmarks still reach the right page.
  async redirects() {
    return [
      { source: "/about-us", destination: "/about", permanent: true },
      { source: "/new-prayer-times", destination: "/prayer-times", permanent: true },
      { source: "/member-registration-form", destination: "/membership", permanent: true },
      { source: "/warrnambool-islamic-society-donation", destination: "/donate", permanent: true },
      { source: "/contact-us", destination: "/contact", permanent: true },
      { source: "/wis-is-registered-with-acnc", destination: "/acnc", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self)" },
        ],
      },
    ];
  },
  partialPrefetching: true,
  experimental: {
    // Gallery photos are shrunk in the browser first, then posted to the server to be tidied. The host accepts about 4.5 MB.
    serverActions: { bodySizeLimit: '4.5mb' },
    // Dev only. Skip the automatic "must load instantly" check on every page: the admin area is
    // behind a login, so it can never be instant, and the check only fills the dev screen with
    // warnings. Production behaviour is unchanged.
    instantInsights: { validationLevel: "manual-warning" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
