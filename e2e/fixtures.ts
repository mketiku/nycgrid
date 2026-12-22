import { test as base, expect } from "@playwright/test";
import { CAMERAS } from "../src/lib/cameras/data";

// Valid 1x1 PNG so Chromium's image decoder succeeds (avoids broken-image / canvas errors)
export const STUB_IMAGE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64"
);

export const FIRST_CAMERA = CAMERAS.find((c) => c.isOnline) ?? CAMERAS[0];

export const test = base.extend({
  page: async ({ page }, provide) => {
    const pageErrors: Error[] = [];
    page.on("pageerror", (err) => pageErrors.push(err));

    // Stub all camera image proxy requests — no real DOT calls
    await page.route("**/api/camera-image/**", (route) => {
      void route.fulfill({
        status: 200,
        contentType: "image/png",
        body: STUB_IMAGE,
      });
    });

    await provide(page);

    expect(
      pageErrors.map((e) => e.message),
      "Unexpected uncaught page errors"
    ).toEqual([]);
  },
});

export { expect };
