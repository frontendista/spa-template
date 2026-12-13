import { type Page, expect, test } from "@playwright/test";

interface Icon {
	src: string;
	sizes: string;
	purpose?: string;
}

function isIcon(value: unknown): value is Icon {
	return (
		typeof value === "object" &&
		value !== null &&
		"src" in value &&
		typeof value.src === "string" &&
		"sizes" in value &&
		typeof value.sizes === "string" &&
		(!("purpose" in value) || typeof value.purpose === "string")
	);
}

/** Opens the home page and loads the manifest that the page links to. */
async function getManifest(page: Page) {
	await page.goto("/");
	const href = await page.locator('link[rel="manifest"]').getAttribute("href");
	expect(href).toBeTruthy();

	const response = await page.request.get(href ?? "");
	expect(response.ok()).toBe(true);
	const manifest: unknown = await response.json();
	return manifest;
}

/** The `icons` list of the manifest. Fails when an icon has no `src` or `sizes`. */
function getIcons(manifest: unknown) {
	const icons =
		typeof manifest === "object" && manifest !== null && "icons" in manifest
			? manifest.icons
			: undefined;
	if (!Array.isArray(icons) || !icons.every(isIcon)) {
		throw new Error("The manifest has no valid `icons` list.");
	}
	return icons;
}

/** Width and height of a PNG image, from its IHDR chunk. */
function pngSize(png: Uint8Array) {
	const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
	return `${view.getUint32(16)}x${view.getUint32(20)}`;
}

// The fields that Chrome, Edge, and Android need to show the install prompt.
// Headless Chromium does not run the install check itself, so the test checks
// the fields.
test("user can install the app", async ({ page }) => {
	const manifest = await getManifest(page);

	expect(manifest).toMatchObject({
		// A fixed app id: the installed app stays the same app when `start_url`
		// changes.
		id: "/",
		start_url: "/",
		scope: "/",
		display: "standalone",
	});
	expect(manifest).toHaveProperty("name");
	expect(manifest).toHaveProperty("short_name");

	const icons = getIcons(manifest).map(({ sizes, purpose }) => `${sizes} ${purpose ?? "any"}`);
	expect(icons).toEqual(expect.arrayContaining(["192x192 any", "512x512 any", "512x512 maskable"]));
});

test("page head agrees with the manifest", async ({ page }) => {
	const manifest = await getManifest(page);

	// The tag without `media` is the default color. The manifest has only one color.
	const themeColor = await page
		.locator('meta[name="theme-color"]:not([media])')
		.getAttribute("content");
	const iosTitle = await page
		.locator('meta[name="apple-mobile-web-app-title"]')
		.getAttribute("content");
	expect(manifest).toMatchObject({
		theme_color: themeColor,
		short_name: iosTitle,
	});
	// Home screens cut longer names.
	expect(iosTitle?.length).toBeLessThanOrEqual(12);
});

/** The background color of the page, as `rgb(...)`. */
function getPageBackground(page: Page) {
	return page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
}

/** The color that the browser gives to its title bar, as `rgb(...)`. */
function getTitleBarColor(page: Page) {
	return page.evaluate(() => {
		// The browser uses the first tag whose `media` matches.
		const tag = [...document.querySelectorAll('meta[name="theme-color"]')].find((meta) => {
			const media = meta.getAttribute("media");
			return !media || matchMedia(media).matches;
		});
		// The browser converts the color to `rgb(...)`, as for the page background.
		const probe = document.createElement("div");
		probe.style.color = tag?.getAttribute("content") ?? "";
		document.body.append(probe);
		const rgb = getComputedStyle(probe).color;
		probe.remove();
		return rgb;
	});
}

// The browser paints the title bar of the installed app (and the toolbar of
// mobile browsers) with the theme color. When it is the page background, the
// title bar looks like a part of the page. The page is dark by default and
// light with `prefers-color-scheme: light`, so each scheme has its own tag.
for (const colorScheme of ["dark", "light"] as const) {
	test(`title bar has the color of the page (${colorScheme})`, async ({ page }) => {
		const manifest = await getManifest(page);
		const defaultColor = await page
			.locator('meta[name="theme-color"]:not([media])')
			.getAttribute("content");
		expect(manifest).toMatchObject({
			theme_color: defaultColor,
			background_color: defaultColor,
		});

		await page.emulateMedia({ colorScheme });
		expect(await getTitleBarColor(page)).toBe(await getPageBackground(page));
	});

	// A theme switch sets `data-theme` on `<html>`
	// (`@frontendista/design-system/theme.css`). Then the page does not follow
	// the system theme, and the title bar must not follow it either.
	test(`title bar has the color of the theme that the page selects (system: ${colorScheme})`, async ({
		page,
	}) => {
		await page.emulateMedia({ colorScheme });
		await page.goto("/");

		// The last step removes `data-theme`: the page follows the system theme again.
		for (const theme of ["dark", "light", undefined]) {
			await page.evaluate((value) => {
				if (value) {
					document.documentElement.dataset["theme"] = value;
				} else {
					delete document.documentElement.dataset["theme"];
				}
			}, theme);

			const pageBackground = await getPageBackground(page);
			await expect.poll(() => getTitleBarColor(page), `data-theme: ${theme}`).toBe(pageBackground);
		}
	});
}

test("app icons have the sizes that the page and the manifest declare", async ({ page }) => {
	const icons = [
		...getIcons(await getManifest(page)),
		{
			src: "/apple-touch-icon.png",
			sizes: "180x180",
		},
	];

	for (const { src, sizes } of icons) {
		const response = await page.request.get(src);
		expect(response.ok(), src).toBe(true);
		expect(response.headers()["content-type"], src).toBe("image/png");
		expect(pngSize(await response.body()), src).toBe(sizes);
	}
});

test("user sees pages without horizontal scrolling", async ({ page }) => {
	for (const url of ["/", "/about", "/he/about", "/this-page-does-not-exist"]) {
		await page.goto(url);
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
		);
		expect(overflow, url).toBe(0);
	}
});
