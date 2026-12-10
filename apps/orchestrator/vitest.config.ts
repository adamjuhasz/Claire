import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The worker test starts a real Chromium.
    testTimeout: 120_000,
    hookTimeout: 60_000,
  },
});
