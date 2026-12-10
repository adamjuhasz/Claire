import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Every test starts a gym in this process and walks its pages.
    testTimeout: 120_000,
    hookTimeout: 60_000,
  },
});
