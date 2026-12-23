/** @type {import('next').NextConfig} */
// Baseline security headers on every route. HTTPS + HSTS are already
// enforced by Vercel (http:// 308-redirects to https://, and
// Strict-Transport-Security is set on the custom domain).
//
// No Content-Security-Policy yet on purpose: the site embeds Posh checkout,
// Spotify/Apple Music players, Supabase media and Vercel Analytics, and a
// wrong CSP silently breaks those. Add one in report-only mode first if
// you want to go further.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig = {
  // Event link previews read these off disk when they're asked for, so they
  // have to ship with that route (src/app/og/event/[id]). The key is a glob,
  // where [id] would mean "i or d".
  outputFileTracingIncludes: {
    "/og/**": ["./public/footage/*.webp", "./public/logo-white.webp"],
  },
  // Event flyers are uploaded as multi-megabyte PNGs, so they go through the
  // optimizer. Uploads get a fresh UUID name, so a cached copy is never stale.
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/content-photos/**",
      },
    ],
  },
  async redirects() {
    // Pages retired in the 2027 redesign.
    return [
      { source: "/spotlights", destination: "/events", permanent: true },
      { source: "/battles", destination: "/events", permanent: true },
      { source: "/battles/:id", destination: "/events", permanent: true },
      { source: "/leaderboard", destination: "/events", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  experimental: {
    serverActions: {
      // Server Actions default to a 1MB request body cap, which silently
      // breaks video uploads. Matches the 50MB validation in
      // src/app/eboard/(protected)/videos/actions.ts, with headroom for
      // multipart/form-data overhead.
      bodySizeLimit: "55mb",
    },
  },
};

export default nextConfig;
