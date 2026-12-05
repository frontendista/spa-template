import { expect, test } from "@playwright/test";

import { expectNoAxeViolations } from "#e2e/axe";

test("user reads a page in Czech", async ({ page }) => {
	await page.goto("/cs/about");

	await expect(page.locator("html")).toHaveAttribute("lang", "cs");
	await expect(page).toHaveTitle("O nás | Šablona SPA");
	await expect(
		page.getByRole("heading", {
			name: "O nás",
			level: 1,
		}),
	).toBeVisible();
	await expectNoAxeViolations(page);

	// Links keep the locale.
	await page.getByRole("link", { name: "Přejít na úvodní stránku" }).click();

	await expect(page).toHaveURL("/cs");
	await expect(
		page.getByRole("heading", {
			name: "Šablona SPA",
			level: 1,
		}),
	).toBeVisible();
});

test("user reads a page in Hebrew from right to left", async ({ page }) => {
	await page.goto("/he");

	await expect(page.locator("html")).toHaveAttribute("lang", "he");
	await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
	await expect(
		page.getByRole("heading", {
			name: "תבנית SPA",
			level: 1,
		}),
	).toBeVisible();
	await expectNoAxeViolations(page);
});

test("user changes the language, and the home page keeps it", async ({ page }) => {
	await page.goto("/about");
	const languages = page.getByRole("navigation", { name: "Language" });
	await expect(languages.getByRole("link", { name: "English" })).toHaveAttribute(
		"aria-current",
		"page",
	);

	await languages.getByRole("link", { name: "Čeština" }).click();

	await expect(page).toHaveURL("/cs/about");
	await expect(
		page.getByRole("heading", {
			name: "O nás",
			level: 1,
		}),
	).toBeVisible();
	await expect(
		page.getByRole("navigation", { name: "Jazyk" }).getByRole("link", { name: "Čeština" }),
	).toHaveAttribute("aria-current", "page");

	await page.goto("/");

	await expect(page).toHaveURL("/cs");
	await expect(
		page.getByRole("heading", {
			name: "Šablona SPA",
			level: 1,
		}),
	).toBeVisible();
});

test.describe("with a Czech browser", () => {
	test.use({ locale: "cs-CZ" });

	test("user opens the home page in Czech", async ({ page }) => {
		await page.goto("/");

		await expect(page).toHaveURL("/cs");
		await expect(
			page.getByRole("heading", {
				name: "Šablona SPA",
				level: 1,
			}),
		).toBeVisible();
	});

	test("user opens an English URL, and it stays English", async ({ page }) => {
		await page.goto("/about");

		await expect(
			page.getByRole("heading", {
				name: "About",
				level: 1,
			}),
		).toBeVisible();
		await expect(page).toHaveURL("/about");
	});
});

// Vercel sends the shell of the locale for each URL that the build does not
// prerender. Crawlers and link previews read it without JavaScript. A shell has
// no page content (see `localeShells` in vite.config.ts).
test("shell of each locale is in its language", async ({ request }) => {
	const shells = [
		{
			url: "/_shell.html",
			lang: "en",
			title: "SPA Template",
			loading: "Loading…",
		},
		{
			url: "/cs/_shell.html",
			lang: "cs",
			title: "Šablona SPA",
			loading: "Načítání…",
		},
	];
	for (const { url, lang, title, loading } of shells) {
		const shell = await (await request.get(url)).text();

		// The `<html>` tag also has the StyleX class of the page colors.
		expect(shell, url).toContain(`<html lang="${lang}" dir="ltr" translate="no" `);
		expect(shell, url).toContain(`<title>${title}</title>`);
		expect(shell, url).toContain(loading);
		expect(shell, url).not.toContain("<h1");
	}
});

// The app has its own translations. A browser translation also changes the DOM
// that React controls, so the browser must not offer it. The browser decides
// from the HTML that it loads, so the test reads the HTML without JavaScript.
test("browser does not offer to translate the pages", async ({ request }) => {
	for (const url of ["/", "/cs/about", "/he", "/cs/_shell.html", "/does-not-exist"]) {
		const html = await (await request.get(url)).text();

		expect(html, url).toMatch(/<html [^>]*translate="no"/);
		expect(html, url).toContain('<meta name="google" content="notranslate"/>');
	}
});

test("installed app shows its name in the language of the user", async ({ request }) => {
	const manifest: unknown = await (await request.get("/manifest.webmanifest")).json();

	expect(manifest).toMatchObject({
		lang: "en",
		name: "SPA Template",
		name_localized: {
			cs: { value: "Šablona SPA" },
			he: {
				value: "תבנית SPA",
				dir: "rtl",
			},
		},
	});
});
