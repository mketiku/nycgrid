import { test, expect } from "./fixtures";

test.describe("Gallery empty state", () => {
  test("shows empty state when no shots are saved", async ({ page }) => {
    await page.goto("/gallery");

    await expect(page.getByRole("heading", { name: /my gallery/i })).toBeVisible();
    await expect(page.getByText(/no shots yet/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /explore the map/i })).toBeVisible();
  });
});
