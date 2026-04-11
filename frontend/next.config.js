/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  compress: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
  },
  env: {
    ML_SERVICE_URL: process.env.ML_SERVICE_URL || 'http://localhost:5000',
    ALERT_SERVICE_URL: process.env.ALERT_SERVICE_URL || 'http://localhost:3000',
  },
}

module.exports = nextConfig
