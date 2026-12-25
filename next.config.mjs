// Uploaded photos live in the site's own Firebase Storage bucket. The image service may fetch nothing else.
const storageBucket =
  process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "piticotdej.firebasestorage.app";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverComponentsExternalPackages: ["firebase-admin"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // Prefer sizes that match real display widths on this marketing site.
    deviceSizes: [640, 750, 828, 1080, 1200],
    imageSizes: [32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "storage.googleapis.com",
        pathname: `/${storageBucket}/**`,
      },
      {
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
        pathname: `/v0/b/${storageBucket}/o/**`,
      },
    ],
  },
};

export default nextConfig;
