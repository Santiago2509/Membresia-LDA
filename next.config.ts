import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // sharp usa binarios nativos: se carga tal cual en el servidor
  serverExternalPackages: ["sharp"],
};

export default nextConfig;
