import { type Page, expect, test } from "@playwright/test";

import { expectNoAxeViolations } from "#e2e/axe";

// `colors.background` of the design system, and `site.themeColor`.
const light = {
	background: "rgb(250, 248, 250)",
	themeColor: "#faf8fa",
};
const dark = {
	background: "rgb(0, 0, 0)",
	themeColor: "#000000",
};

/**
 * Records the page background and the title bar color (the first
 * `theme-color` tag whose `media` matches) of the first frame. The browser
 * calls `requestAnimationFrame` before it paints a frame.
 */
async function recordFirstFrame(page: Page) {
	await page.addInitScript(() => {
		requestAnimationFrame(() => {
			const tag = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].find(
				(meta) => !meta.media || matchMedia(meta.media).matches,
			);
			Object.assign(window, {
				firstFrame: {
					background: getComputedStyle(document.documentElement).backgroundColor,
					themeColor: tag?.content,
				},
			});
		});
	});
}

function getFirstFrame(page: Page) {
	return page.evaluate(() => Reflect.get(window, "firstFrame"));
}

/** The page background and the title bar color now. */
function getColors(page: Page) {
	return page.evaluate(() => {
		const tag = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].find(
			(meta) => !meta.media || matchMedia(meta.media).matches,
		);
		return {
			background: getComputedStyle(document.documentElement).backgroundColor,
			themeColor: tag?.content,
		};
	});
}

function getSavedTheme(page: Page) {
	return page.evaluate(() => localStorage.getItem("theme"));
}

/**
 * The prerendered page shows before the app hydrates it. Before that, the
 * theme options have no change handler. So wait until the page has loaded all
 * its files, as accessibility.spec.ts does.
 */
async function waitForApp(page: Page) {
	await page.waitForLoadState("networkidle");
}

test("user selects a theme, and the next pages show it from the first frame", async ({ page }) => {
	// React reports a hydration error when the inline script changes the page in
	// a way that React does not accept.
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await recordFirstFrame(page);
	await page.emulateMedia({ colorScheme: "dark" });
	await page.goto("/cs/about");
	await waitForApp(page);

	const theme = page.getByRole("group", { name: "Motiv" });
	await expect(theme.getByRole("radio", { name: "Podle systému" })).toBeChecked();
	expect(await getFirstFrame(page)).toEqual(dark);

	await theme.getByRole("radio", { name: "Světlý" }).click();
	await expect.poll(() => getColors(page)).toEqual(light);
	expect(await getSavedTheme(page)).toBe("light");
	await expectNoAxeViolations(page);

	await page.reload();
	await waitForApp(page);
	expect(await getFirstFrame(page)).toEqual(light);
	// The prerendered page shows "System". The app shows the saved theme after
	// hydration.
	await expect(theme.getByRole("radio", { name: "Světlý" })).toBeChecked();

	// The saved theme does not follow the system theme.
	await page.emulateMedia({ colorScheme: "light" });
	await page.emulateMedia({ colorScheme: "dark" });
	await expect.poll(() => getColors(page)).toEqual(light);

	await theme.getByRole("radio", { name: "Tmavý" }).click();
	await expect.poll(() => getColors(page)).toEqual(dark);
	expect(await getSavedTheme(page)).toBe("dark");

	await page.emulateMedia({ colorScheme: "light" });
	await page.reload();
	expect(await getFirstFrame(page)).toEqual(dark);
	await expect(theme.getByRole("radio", { name: "Tmavý" })).toBeChecked();
	expect(errors).toEqual([]);
});

test("user goes back to the system theme", async ({ page }) => {
	await page.emulateMedia({ colorScheme: "light" });
	await page.goto("/about");
	await waitForApp(page);
	const theme = page.getByRole("group", { name: "Theme" });
	await theme.getByRole("radio", { name: "Dark" }).click();
	await expect.poll(() => getColors(page)).toEqual(dark);

	await theme.getByRole("radio", { name: "System" }).click();

	await expect.poll(() => getColors(page)).toEqual(light);
	expect(await getSavedTheme(page)).toBeNull();
	await page.emulateMedia({ colorScheme: "dark" });
	await expect.poll(() => getColors(page)).toEqual(dark);
});

test("user selects a theme, and the other tabs show it", async ({ page, context }) => {
	await page.emulateMedia({ colorScheme: "dark" });
	await page.goto("/about");
	await waitForApp(page);
	const other = await context.newPage();
	await other.emulateMedia({ colorScheme: "dark" });
	await other.goto("/");
	await waitForApp(other);

	await page.getByRole("radio", { name: "Light" }).click();

	await expect.poll(() => getColors(other)).toEqual(light);
	await expect(other.getByRole("radio", { name: "Light" })).toBeChecked();
});

test("user selects a theme in Hebrew", async ({ page }) => {
	await page.emulateMedia({ colorScheme: "dark" });
	await page.goto("/he");
	await waitForApp(page);
	const theme = page.getByRole("group", { name: "ערכת נושא" });
	await expect(theme.getByRole("radio", { name: "לפי המערכת" })).toBeChecked();

	await theme.getByRole("radio", { name: "בהיר" }).click();

	await expect.poll(() => getColors(page)).toEqual(light);
	await expectNoAxeViolations(page);
});
