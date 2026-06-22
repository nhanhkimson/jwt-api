import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["swagger-ui-react"],
  outputFileTracingIncludes: {
    "/api/openapi.yaml": ["./openapi.yaml", "./public/openapi.yaml"],
  },
};

export default nextConfig;
