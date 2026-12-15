import type { NextConfig } from "next";

const isGitHubPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  output: "export",
  basePath: isGitHubPages ? "/portfolio-3d" : "",
  assetPrefix: isGitHubPages ? "/portfolio-3d/" : "",
};

export default nextConfig;