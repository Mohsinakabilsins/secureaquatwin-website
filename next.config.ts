import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  turbopack: { root: path.resolve(".") },
  images: { formats: ["image/avif", "image/webp"] },
};
export default config;
