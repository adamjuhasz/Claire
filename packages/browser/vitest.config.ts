import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The browser tests start a real Chromium.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
