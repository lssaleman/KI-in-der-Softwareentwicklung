import type { NextConfig } from "next";
import { realpathSync, lstatSync } from "node:fs";
import path from "node:path";

function resolveTurbopackRoot(): string | undefined {
  try {
    const nmPath = path.join(process.cwd(), "node_modules");
    const stat = lstatSync(nmPath);
    if (stat.isSymbolicLink()) {
      const real = realpathSync(nmPath);
      return path.dirname(real);
    }
  } catch {
    // node_modules not found or inaccessible
  }
  return undefined;
}

const turbopackRoot = resolveTurbopackRoot();

const nextConfig: NextConfig = {
  ...(turbopackRoot && turbopackRoot !== process.cwd()
    ? { turbopack: { root: turbopackRoot } }
    : {}),
};

export default nextConfig;
