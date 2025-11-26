/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone', // Requis pour Docker
  eslint: {
    ignoreDuringBuilds: true, // Ignorer ESLint pendant le build Docker
  },
  typescript: {
    ignoreBuildErrors: true, // Ignorer les erreurs TypeScript pendant le build
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
  images: {
    domains: ['localhost'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
  },
}

module.exports = nextConfig
