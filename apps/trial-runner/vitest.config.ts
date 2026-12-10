import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The loop test starts the gym and a real Chromium.
    testTimeout: 120_000,
    hookTimeout: 60_000,
  },
});
