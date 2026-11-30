/** @type {import('next').NextConfig} */
// Static demo build: `next build` writes a fully static site to ./out
// (no Node server, no API routes). Netlify serves that folder directly.
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;
