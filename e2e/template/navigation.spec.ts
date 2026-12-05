import { expect, test } from "@playwright/test";

test("user opens the home page", async ({ page }) => {
	await page.goto("/");

	await expect(page).toHaveTitle("SPA Template");
	await expect(
		page.getByRole("heading", {
			name: "SPA Template",
			level: 1,
		}),
	).toBeVisible();
});
