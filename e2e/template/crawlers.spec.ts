import { type Page, expect, test } from "@playwright/test";

import { expectNoAxeViolations } from "#e2e/axe";

// The tags contain absolute URLs with the origin of the site (`getSiteUrls` in
// vite.config.ts), not the origin of the test server (other port). So the tests compare paths only.
const path = (url: string) => new URL(url).pathname;

/** The `hreflang` links of the page head, as `hreflang path` strings. */
async function getAlternates(page: Page) {
	const links = await page
		.locator('head link[rel="alternate"]')
		.evaluateAll((elements) =>
			elements.map((element) => [element.getAttribute("hreflang"), element.getAttribute("href")]),
		);
	return links.map(([hreflang, href]) => `${hreflang} ${path(href ?? "")}`);
}

test("crawler reads robots.txt and finds the sitemap", async ({ request }) => {
	const response = await request.get("/robots.txt");

	expect(response.ok()).toBe(true);
	const robots = await response.text();
	expect(robots).toContain("User-agent: *");
	expect(robots).toMatch(/^Sitemap: https?:\/\/\S+\/sitemap\.xml$/m);
});

test("crawler finds the sitemap in the page head", async ({ page, request }) => {
	await page.goto("/");
	const href = await page.locator('head link[rel="sitemap"]').getAttribute("href");

	expect(href).toBe("/sitemap.xml");
	const response = await request.get(href ?? "");
	expect(response.ok()).toBe(true);
	expect(await response.text()).toContain("<urlset");
});

test("LLM reads llms.txt and finds the name and the description of the site", async ({
	request,
}) => {
	const response = await request.get("/llms.txt");

	expect(response.ok()).toBe(true);
	expect(response.headers()["content-type"]).toContain("text/plain");
	expect(await response.text()).toBe(
		"# SPA Template\n\n> A single-page app built with React and TanStack.\n",
	);
});

test("sitemap lists each page in each locale with its translations", async ({ request }) => {
	const response = await request.get("/sitemap.xml");

	expect(response.ok()).toBe(true);
	const sitemap = await response.text();
	const urls = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), ([, loc = ""]) => path(loc));
	// No SPA shells, manifest, or robots.txt. The order is the order of the
	// prerender crawl, so it can change.
	const pages = ["/", "/about", "/cs", "/cs/about", "/he", "/he/about"];
	expect(urls).toEqual(expect.arrayContaining(pages));
	expect(urls).toHaveLength(pages.length);

	const about = sitemap.match(/<url>\s*<loc>[^<]+\/cs\/about<\/loc>[\s\S]*?<\/url>/)?.[0] ?? "";
	const alternates = Array.from(
		about.matchAll(/<xhtml:link rel="alternate" href="([^"]+)" hreflang="([^"]+)"/g),
		([, href = "", hreflang]) => `${hreflang} ${path(href)}`,
	);
	expect(alternates).toEqual(["en /about", "cs /cs/about", "he /he/about", "x-default /about"]);
});

test("crawler finds the canonical URL and the translations of a page", async ({ page }) => {
	// Without JavaScript, as crawlers read the prerendered HTML.
	await page.context().route("**/*.js", (route) => route.abort());
	await page.goto("/cs/about");

	await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/cs\/about$/);
	await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", /\/cs\/about$/);
	expect(await getAlternates(page)).toEqual([
		"en /about",
		"cs /cs/about",
		"he /he/about",
		"x-default /about",
	]);
	await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test("crawler finds the title, description, and language of a page", async ({ page }) => {
	await page.context().route("**/*.js", (route) => route.abort());
	await page.goto("/cs/about");

	await expect(page).toHaveTitle("O nás | Šablona SPA");
	await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "O nás");
	const description = "Zjistěte, co je tato aplikace a kdo ji vytváří.";
	await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", description);
	await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
		"content",
		description,
	);
	await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "cs_CZ");
	// Structured data is only on the home page.
	await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
});

test("crawler finds the site name in the structured data of the home page", async ({ page }) => {
	await page.context().route("**/*.js", (route) => route.abort());
	await page.goto("/he");

	const data: unknown = JSON.parse(
		(await page.locator('script[type="application/ld+json"]').textContent()) ?? "",
	);
	expect(data).toMatchObject({
		"@context": "https://schema.org",
		"@type": "WebSite",
		name: "תבנית SPA",
		url: expect.stringMatching(/\/he$/),
		inLanguage: "he",
	});
});

test("page changes its canonical URL after a navigation", async ({ page }) => {
	await page.goto("/he");
	await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/he$/);

	await page.getByRole("link", { name: "אודות" }).click();

	await expect(page.getByRole("heading", { level: 1 })).toHaveText("אודות");
	await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/he\/about$/);
	expect(await getAlternates(page)).toContain("x-default /about");
});

test("search engines do not index the not-found page", async ({ page }) => {
	await page.goto("/this-page-does-not-exist");

	await expect(
		page.getByRole("heading", {
			name: "Page not found",
			level: 1,
		}),
	).toBeVisible();
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
	await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
	await expect(page.locator('link[rel="alternate"]')).toHaveCount(0);
	await expectNoAxeViolations(page);

	await page.getByRole("link", { name: "Go to the home page" }).click();

	await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/$/);
	await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

// Vercel sends `/404.html` (the not-found page of the default locale) with
// status 404 for each URL that matches no file and no rewrite (see `rewrites`
// in vercel.json). `pnpm preview` renders these URLs on the server, so the
// tests send the file themselves.
test("user sees the not-found page from 404.html and goes to the home page of the locale", async ({
	page,
}) => {
	// React reports a hydration error when the HTML of the file does not match
	// the page that the router shows (see `notFoundPage` in vite.config.ts).
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	const notFound = await (await page.request.get("/404.html")).text();
	// The file is the not-found page, so crawlers that do not run JavaScript
	// also see its `noindex`.
	expect(notFound).not.toContain('rel="canonical"');
	expect(notFound).toContain("noindex");

	const url = "/cs/this-page-does-not-exist";
	await page.route(`**${url}`, (route) =>
		route.fulfill({
			status: 404,
			body: notFound,
			contentType: "text/html",
		}),
	);
	const response = await page.goto(url);

	// Vercel has one `404.html` for all URLs, so the page is in the default
	// locale.
	expect(response?.status()).toBe(404);
	await expect(
		page.getByRole("heading", {
			name: "Page not found",
			level: 1,
		}),
	).toBeVisible();
	await expect(page).toHaveTitle("Page not found | SPA Template");
	await expect(page.locator("html")).toHaveAttribute("lang", "en");
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
	await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
	await expectNoAxeViolations(page);
	await page.waitForLoadState("networkidle");
	expect(errors).toEqual([]);

	// The link keeps the locale of the URL.
	const homeLink = page.getByRole("link", { name: "Go to the home page" });
	await expect(homeLink).toHaveAttribute("href", "/cs");
	await homeLink.click();

	await expect(page).toHaveURL("/cs");
	await expect(
		page.getByRole("heading", {
			name: "Šablona SPA",
			level: 1,
		}),
	).toBeVisible();
	await expect(page.locator("html")).toHaveAttribute("lang", "cs");
	await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});
