/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  outputFileTracingExcludes: {
    '*': [
      'services/**/*',
      'apps/**/*',
      'graph-engine/**/*',
      'reports/**/*',
      'ml/Ethereum-Fraud-Detection-main/**/*',
      'ml/TDSC-ARTEMIS-main/**/*',
      'ml/data/**/*',
      'ml/features/**/*',
      'ml/models/baseline/**/*',
      'ml/models/graph_neural_networks/**/*',
      'ml/scripts/**/*',
      'ml/tests/**/*',
    ],
  },
}

export default nextConfig