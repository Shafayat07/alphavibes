/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Self-contained server build for cPanel / Node.js hosting (produces .next/standalone/server.js).
  output: "standalone",
  // Prisma loaded at runtime (not bundled) + force its generated client/engine into trace.
  serverExternalPackages: ["@prisma/client", ".prisma/client"],
  outputFileTracingIncludes: {
    "/**": ["./node_modules/.prisma/client/**/*", "./node_modules/@prisma/client/**/*"],
  },
  // Allow the Cloudflare quick-tunnel origin to reach dev assets/HMR when sharing.
  allowedDevOrigins: ["*.trycloudflare.com"],
  images: {
    // Shared hosting usually lacks the native image optimizer (sharp) — serve images
    // as-is so they always load reliably.
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "**.public.blob.vercel-storage.com" },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;
