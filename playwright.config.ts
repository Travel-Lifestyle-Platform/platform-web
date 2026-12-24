import { defineConfig, devices } from "@playwright/test";

// E2E against a running platform (the k3d dev cluster by default): sign-in goes through the real Authentik,
// so it runs locally, not in CI. `E2E_USER` / `E2E_PASSWORD`: a throwaway dev test user (W-022).
export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts",
  workers: 1,
  reporter: "list",
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost", trace: "retain-on-failure" },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
});
