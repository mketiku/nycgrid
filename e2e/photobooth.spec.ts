import { test, expect, FIRST_CAMERA } from "./fixtures";

test.describe("Photobooth flow", () => {
  test("shows preflight screen with terms agreement on first visit", async ({ page }) => {
    await page.goto(`/photobooth/${FIRST_CAMERA.id}`);

    await expect(page.getByRole("heading", { name: /before you head out/i })).toBeVisible();

    // Agree to terms — the checkbox is sr-only with a custom visual overlay.
    const termsLabel = page.getByTestId("photobooth-terms-label");
    await expect(termsLabel).toBeVisible();
    await termsLabel.click();

    // CTA button becomes enabled
    const ctaButton = page.getByRole("button", { name: /open photobooth/i });
    await expect(ctaButton).toBeEnabled();
  });

  test("capture button is visible after accepting terms", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("nycgrid-photobooth-agreed", "1");
    });

    await page.goto(`/photobooth/${FIRST_CAMERA.id}`);

    // Should land directly on the photobooth client (no preflight)
    const captureButton = page.getByRole("button", { name: /shoot/i });
    await expect(captureButton).toBeVisible({ timeout: 15_000 });
  });

  test("captures a polaroid shot and saves it to the gallery", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("nycgrid-photobooth-agreed", "1");
    });

    await page.goto(`/photobooth/${FIRST_CAMERA.id}`);

    // Select 1-shot Polaroid frame for a single 3s countdown
    await page.getByRole("button", { name: /polaroid/i }).click();
    await page.getByRole("button", { name: /shoot/i }).click();

    // Wait for result state (Save button appears when canvas compositing finishes)
    await expect(page.getByRole("button", { name: /^save$/i })).toBeVisible({
      timeout: 15_000,
    });

    // Navigate to /gallery and verify the auto-saved shot appears
    await page.goto("/gallery");
    await expect(page.getByRole("heading", { name: /my gallery/i })).toBeVisible();
    await expect(page.getByText(/no shots yet/i)).not.toBeVisible();
    await expect(page.getByText(FIRST_CAMERA.name).first()).toBeVisible();
  });
});
