import { expect, test } from "@playwright/test";

test("user sees a loading message while a slow page loads", async ({ page }) => {
	await page.goto("/this-page-does-not-exist");
	await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();

	// Make the code of the next page arrive slowly, like on a slow network.
	let releaseScripts: (() => void) | undefined;
	const scriptsReleased = new Promise<void>((resolve) => {
		releaseScripts = resolve;
	});
	await page.route("**/*.js", async (route) => {
		await scriptsReleased;
		await route.continue();
	});

	await page.getByRole("link", { name: "Go to the home page" }).click();

	await expect(page.getByText("Loading…")).toBeVisible();

	releaseScripts?.();

	await expect(page).toHaveURL("/");
	await expect(page.getByRole("main")).toBeAttached();
	await expect(page.getByText("Loading…")).toBeHidden();
});
