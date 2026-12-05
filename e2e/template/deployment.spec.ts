import { readFileSync, readdirSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { defaultLocale, localeCodes } from "$/config/i18n";

interface VercelConfig {
	outputDirectory: string;
	rewrites: unknown[];
	headers: { source: string; headers: { key: string; value: string }[] }[];
}

const vercelConfig: VercelConfig = JSON.parse(readFileSync("vercel.json", "utf8"));

/**
 * The regular expression of a `source` in vercel.json. The test supports
 * literal paths and regular expression groups (`/assets/(.*)`). It fails for
 * other syntax (for example, `:param`), so that it does not check a rule
 * incorrectly.
 */
function toSourcePattern(source: string) {
	const parts = source.split(/(\([^)]*\))/);
	if (parts.some((part, index) => index % 2 === 0 && /[:*+?{}()]/.test(part))) {
		throw new Error(
			`The test cannot read the header source "${source}" of vercel.json. Add its syntax to \`toSourcePattern\` in e2e/template/deployment.spec.ts.`,
		);
	}
	const pattern = parts
		.map((part, index) => (index % 2 === 0 ? part.replace(/[.^$|[\]\\]/g, "\\$&") : part))
		.join("");
	return new RegExp(`^${pattern}$`);
}

/**
 * The headers that vercel.json sends for `path`, with lowercase names. When
 * two rules set the same header, the later rule wins.
 */
function getVercelHeaders(path: string) {
	const headers = new Map<string, string>();
	for (const rule of vercelConfig.headers) {
		if (toSourcePattern(rule.source).test(path)) {
			for (const { key, value } of rule.headers) {
				headers.set(key.toLowerCase(), value);
			}
		}
	}
	return headers;
}

/**
 * The full paths of the routes, for example `/posts/$postId`, from the route
 * tree that TanStack Router generates.
 */
function getRoutePaths() {
	const routeTree = readFileSync("src/routeTree.gen.ts", "utf8");
	const fullPaths = /interface FileRoutesByFullPath \{([^}]*)\}/.exec(routeTree)?.[1] ?? "";
	return Array.from(fullPaths.matchAll(/^\s*'([^']+)':/gm), ([, path = ""]) => path);
}

/**
 * The Vercel path pattern of a TanStack Router path: `$id` → `:id`,
 * `{-$id}` → `:id?`, and a splat (`$`) → `:path*`.
 */
function toVercelPath(path: string) {
	return path
		.replace(/(.)\/$/, "$1")
		.replace(/\{-\$(\w+)\}/g, ":$1?")
		.replace(/\{\$(\w+)\}/g, ":$1")
		.replace(/\/\$(?=\/|$)/g, "/:path*")
		.replace(/\$(\w+)/g, ":$1");
}

// Vercel sends `/404.html` with status 404 for each URL that matches no file
// and no rewrite. The build prerenders the pages with static paths. A page with a dynamic path (`/posts/$postId`) needs a rewrite
// to the SPA shell of its locale. Other rewrites would send status 200 for
// URLs that do not exist.
test("vercel.json sends each page with a dynamic path to the SPA shell", () => {
	const otherLocales = localeCodes.filter((locale) => locale !== defaultLocale);
	const expected = getRoutePaths()
		.filter((path) => path.includes("$"))
		.flatMap((path) => {
			const source = toVercelPath(path);
			return [
				{
					source,
					destination: "/_shell.html",
				},
				...(otherLocales.length > 0
					? [
							{
								source: `/:locale(${otherLocales.join("|")})${source}`,
								destination: "/:locale/_shell.html",
							},
						]
					: []),
			];
		});

	const { rewrites } = vercelConfig;

	expect(getRoutePaths()).toContain("/");
	expect(rewrites).toHaveLength(expected.length);
	expect(rewrites).toEqual(expect.arrayContaining(expected));
});

// Vercel deploys `outputDirectory` of vercel.json. `pnpm build` writes to this
// folder (`getProdDir` in vite.config.ts). `pnpm preview` must serve the same
// folder.
test("pnpm preview serves the folder that Vercel deploys", () => {
	const { scripts }: { scripts: Record<string, string> } = JSON.parse(
		readFileSync("package.json", "utf8"),
	);
	const dir = /--dir (\S+)/.exec(scripts["preview"] ?? "")?.[1];

	expect(`${dir}/.output/public`).toBe(vercelConfig.outputDirectory);
});

// The build files (JavaScript and CSS) have a content hash in their names, so
// each new version has a new URL, and browsers can keep them for one year
// (`immutable`). The other files (pages, the manifest, icons) keep their URLs,
// so browsers must not keep them. The preview server does not send the headers
// of vercel.json for files (see `routeRules` in vite.config.ts), so the test
// reads vercel.json.
test("vercel.json caches only the files with a content hash", async ({ page }) => {
	await page.goto("/");
	const toPath = (url: string | null) => new URL(url ?? "", page.url()).pathname;
	const buildFiles = (
		await page
			.locator('script[src], link[rel="stylesheet"], link[rel="modulepreload"]')
			.evaluateAll((elements) =>
				elements.map((element) => element.getAttribute("src") ?? element.getAttribute("href")),
			)
	).map(toPath);
	const linkedFiles = (
		await page
			.locator('link[rel="manifest"], link[rel~="icon"], link[rel="apple-touch-icon"]')
			.evaluateAll((elements) => elements.map((element) => element.getAttribute("href")))
	).map(toPath);
	const otherFiles = [
		"/",
		"/about",
		"/404.html",
		"/robots.txt",
		"/sitemap.xml",
		...localeCodes.map((locale) =>
			locale === defaultLocale ? "/_shell.html" : `/${locale}/_shell.html`,
		),
		...readdirSync("public").map((name) => `/${name}`),
		...linkedFiles,
	];

	expect(buildFiles.length).toBeGreaterThan(0);
	for (const path of buildFiles) {
		expect(getVercelHeaders(path).get("cache-control"), path).toContain("immutable");
	}
	for (const path of otherFiles) {
		expect(getVercelHeaders(path).get("cache-control") ?? "", path).not.toContain("immutable");
	}
});

// `src/routes/manifest[.]webmanifest.ts` sends the media type in `pnpm dev`.
// The build writes the manifest to a static file, so vercel.json sends it.
test("vercel.json sends the manifest with the media type of a web app manifest", async ({
	page,
}) => {
	await page.goto("/");
	const href = await page.locator('link[rel="manifest"]').getAttribute("href");
	const path = new URL(href ?? "", page.url()).pathname;

	expect(getVercelHeaders(path).get("content-type")).toBe("application/manifest+json");
});

// After a new deployment, the JavaScript files of the old deployment do not
// exist, and Vercel sends status 404 for them. A page that was open before the
// deployment loads again when it cannot load the code of a route
// (`lazyRouteComponent` of TanStack Router).
test("open page loads again when a file of an old deployment does not exist", async ({ page }) => {
	const loadedFiles = new Set<string>();
	let documentRequests = 0;
	let missingFiles = 0;
	let recording = true;
	page.on("request", (request) => {
		if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
			documentRequests += 1;
		} else if (recording) {
			loadedFiles.add(request.url());
		}
	});

	await page.goto("/");
	await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
	// The app has hydrated, and it loaded all the files of the home page.
	await page.waitForLoadState("networkidle");
	recording = false;

	// The new deployment: files that the page did not load before do not exist,
	// until the page loads again.
	await page.route("**/assets/*.js", async (route) => {
		if (documentRequests > 1 || loadedFiles.has(route.request().url())) {
			await route.continue();
			return;
		}
		missingFiles += 1;
		await route.fulfill({
			status: 404,
			contentType: "text/html",
			body: "Not found",
		});
	});

	await page.getByRole("link", { name: "About" }).click();

	await expect(page).toHaveURL("/about");
	await expect(
		page.getByRole("heading", {
			name: "About",
			level: 1,
		}),
	).toBeVisible();
	await expect.poll(() => documentRequests).toBe(2);
	expect(missingFiles).toBeGreaterThan(0);
	// After the reload, the app works: a client-side navigation does not load
	// the page again. The prerendered page shows before the app hydrates it, so
	// wait until the page has loaded all its files. Before that, a click loads a
	// new page.
	await page.waitForLoadState("networkidle");
	await page.getByRole("link", { name: "Go to the home page" }).click();
	await expect(
		page.getByRole("heading", {
			name: "SPA Template",
			level: 1,
		}),
	).toBeVisible();
	expect(documentRequests).toBe(2);
});
