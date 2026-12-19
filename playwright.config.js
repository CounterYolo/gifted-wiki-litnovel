// Tests run against the test build of the tracker (dist-test/page.html, made by npm test) in Chromium, with the Google Sheet blocked,
// so they always use the built-in sheet copies and give the same result every time.
import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  timeout: 120000,
  reporter: "list",
  use: { browserName: "chromium" },
});
