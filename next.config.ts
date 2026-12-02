import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El motor de Yoast se carga tal cual en el servidor (no se empaqueta)
  serverExternalPackages: ["yoastseo", "sharp"],
};

export default nextConfig;
