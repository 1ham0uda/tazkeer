import path from "node:path";
import type { NextConfig } from "next";

// Self-hosted on the project VPS (ADR 0004): standalone Node output, no
// vendor-platform features.
// Content Security Policy: everything from this origin only. Scripts keep
// 'unsafe-inline' because Next.js streams page data in inline scripts and the
// pages are prebuilt (nonces would force every page to render per request);
// the policy still blocks scripts, frames, connections, forms and plugins from
// any other origin. Development adds 'unsafe-eval' for React's dev tooling.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Production only: Safari also upgrades http://localhost, which would stop
  // the local development site loading its styles and fonts on a phone check.
  ...(process.env.NODE_ENV === "production" ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  // Geolocation is reserved for the on-device prayer-time and Qibla tools.
  { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=(), interest-cohort=()" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  // Shared plain logic (ADR 0018) is TypeScript source in the workspace.
  transpilePackages: ["@tazkeer/core"],
  outputFileTracingRoot: path.join(import.meta.dirname, ".."),
  poweredByHeader: false,
  reactStrictMode: true,
  // Development only: lets the iPhone simulator's Safari open the local site
  // by IP for the phone check before each deploy. Production ignores it.
  allowedDevOrigins: ["127.0.0.1"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
