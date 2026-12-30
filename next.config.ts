import type { NextConfig } from "next";

const cloudinaryCloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
if (!cloudinaryCloudName) {
  throw new Error("CLOUDINARY_CLOUD_NAME must be configured.");
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        port: "",
        pathname: `/${cloudinaryCloudName}/image/upload/**`,
        search: "",
      },
    ],
  },
  logging: {
    browserToTerminal: "error",
  },
};

export default nextConfig;
