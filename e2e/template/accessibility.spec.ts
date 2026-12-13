import { expect, test } from "@playwright/test";

test("keyboard user skips to the main content", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
	// The prerendered page shows before the app hydrates it. Before that, the
	// link has no click handler, and the browser adds `#main` to the URL. So
	// wait until the page has loaded all its files.
	await page.waitForLoadState("networkidle");

	await page.keyboard.press("Tab");
	await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();

	await page.keyboard.press("Enter");
	await expect(page.getByRole("main")).toBeFocused();
	await expect(page).toHaveURL("/");
});

test("screen reader user hears the name of each new page after a navigation", async ({ page }) => {
	await page.goto("/");
	await expect(
		page.getByRole("heading", {
			name: "SPA Template",
			level: 1,
		}),
	).toBeVisible();
	// The browser announces the first page load itself.
	await expect(page.getByRole("status")).toHaveText("");

	await page.getByRole("link", { name: "About" }).click();

	await expect(
		page.getByRole("heading", {
			name: "About",
			level: 1,
		}),
	).toBeVisible();
	await expect(page.getByRole("main")).toBeFocused();
	await expect(page.getByRole("status")).toHaveText("About");

	await page.getByRole("link", { name: "Go to the home page" }).click();

	await expect(
		page.getByRole("heading", {
			name: "SPA Template",
			level: 1,
		}),
	).toBeVisible();
	await expect(page.getByRole("main")).toBeFocused();
	await expect(page.getByRole("status")).toHaveText("SPA Template");
});
