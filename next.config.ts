import type { NextConfig } from "next";

const securityHeaders = [
  // CSP — 'unsafe-inline' for styles is required by shadcn/base-ui inline styles
  // and the theme no-flash script; 'unsafe-eval' only if needed by dev tooling.
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // TradingView loads embed scripts from s3 + www; widgets may inject more scripts
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://s3.tradingview.com https://www.tradingview.com https://*.tradingview.com",
      "style-src 'self' 'unsafe-inline' https://s3.tradingview.com https://www.tradingview.com https://*.tradingview.com",
      "img-src 'self' data: blob: https: http:",
      "font-src 'self' data: https://s3.tradingview.com https://www.tradingview.com https://*.tradingview.com",
      "connect-src 'self' https://s3.tradingview.com https://www.tradingview.com https://*.tradingview.com wss://*.tradingview.com https://api.qrserver.com",
      // Advanced Chart + embed widgets render inside TradingView iframes
      "frame-src 'self' https://s3.tradingview.com https://www.tradingview.com https://*.tradingview.com",
      "child-src 'self' https://s3.tradingview.com https://www.tradingview.com https://*.tradingview.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join("; "),
  },
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "X-DNS-Prefetch-Control",
    value: "on",
  },
];

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Links shared before the rename still point at the old APK name.
  async redirects() {
    return [
      {
        source: "/downloads/globalfx-trading.apk",
        destination: "/downloads/trade-india.apk",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/downloads/:path*",
        headers: [
          {
            key: "Content-Type",
            value: "application/vnd.android.package-archive",
          },
          {
            key: "Content-Disposition",
            value: 'attachment; filename="trade-india.apk"',
          },
          {
            key: "Cache-Control",
            value: "no-store, no-cache, must-revalidate",
          },
        ],
      },
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
