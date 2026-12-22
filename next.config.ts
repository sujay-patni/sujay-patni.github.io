import type { NextConfig } from "next";
import { isDesign, themeUrl } from "./src/lib/design";

// Bake the current site default into the static HTML so first-time visitors do
// not see another layout first. An unreachable setting falls back to Terminal.
async function readDefaultDesign() {
  try {
    const response = await fetch(themeUrl, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    const value = response.ok ? (await response.text()).trim() : "";
    if (isDesign(value)) return value;
  } catch {
    // Handled below.
  }
  console.warn("Could not read the site default. Building with Terminal.");
  return "terminal";
}

export default async function config(): Promise<NextConfig> {
  // Build workers inherit this value, so every page uses the same default.
  process.env.NEXT_PUBLIC_DEFAULT_DESIGN ||= await readDefaultDesign();
  return {
    output: "export",
    trailingSlash: true,
    images: { unoptimized: true },
    devIndicators: false,
    env: { NEXT_PUBLIC_DEFAULT_DESIGN: process.env.NEXT_PUBLIC_DEFAULT_DESIGN },
  };
}
