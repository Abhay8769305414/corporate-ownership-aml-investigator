/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['react-force-graph-2d', 'three', 'force-graph'], // Support dynamic rendering components
}

module.exports = nextConfig
