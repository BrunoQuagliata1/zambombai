import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Solo usamos MoveNet. pose-detection importa @mediapipe/pose de forma estática
  // (para BlazePose), pero ese bundle CJS no expone exports nombrados y rompe el
  // empaquetado. Lo redirigimos a un shim inofensivo que nunca se ejecuta.
  turbopack: {
    resolveAlias: {
      "@mediapipe/pose": path.resolve("./src/lib/mediapipe-pose-shim.ts"),
    },
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@mediapipe/pose": path.resolve("./src/lib/mediapipe-pose-shim.ts"),
    };
    return config;
  },
};

export default nextConfig;
