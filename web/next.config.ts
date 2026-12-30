import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV !== 'production';

// Security headers on every page. The CSP only allows our own scripts and styles.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  // Pitch videos (YouTube no-cookie, Vimeo, Loom) and pitch decks (Google Slides, Google Drive, Canva).
  "frame-src https://www.youtube-nocookie.com https://player.vimeo.com https://www.loom.com https://docs.google.com https://drive.google.com https://www.canva.com",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

// GitHub Codespaces serves the dev site from <codespace>-3000.app.github.dev: allow it for form posts and live reload.
const codespace = process.env.CODESPACE_NAME ? `${process.env.CODESPACE_NAME}-3000.${process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN || 'app.github.dev'}` : '';

const config: NextConfig = {
  poweredByHeader: false,
  // The preview builds into a second folder while the first keeps serving (see .devcontainer/live.sh).
  distDir: process.env.NEXT_DIST_DIR || '.next',
  ...(codespace ? { allowedDevOrigins: [codespace] } : {}),
  // Pitch decks are uploaded through a form (up to 25 MB). In Codespaces, form posts arrive from the forwarded address.
  experimental: { serverActions: { bodySizeLimit: '26mb', ...(codespace ? { allowedOrigins: [codespace, 'localhost:3000'] } : {}) } },
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
        ],
      },
    ];
  },
};

export default config;
