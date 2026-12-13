import { defineConfig, loadEnv, perEnvironmentPlugin } from "vite";
import { devtools } from "@tanstack/devtools-vite";
import { lingui } from "@lingui/vite-plugin";
import stylex from "@stylexjs/unplugin/vite";

import { tanstackStart } from "@tanstack/react-start/plugin/vite";

import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import sonda from "sonda/vite";

import { defaultLocale, localeCodes } from "./src/config/i18n.ts";
import vercelConfig from "./vercel.json" with { type: "json" };

/**
 * The headers that `vercel.json` sends for all paths (`/(.*)`), for example
 * the security headers.
 *
 * `pnpm dev` gets no Content Security Policy: the dev server output (Vite
 * modules, HMR, devtools) is not the same as the build output. The build
 * (`pnpm preview` and the E2E tests) gets the full policy.
 */
function vercelGlobalHeaders(command: "build" | "serve") {
	const rule = vercelConfig.headers.find(({ source }) => source === "/(.*)");
	if (!rule) {
		throw new Error("vercel.json has no `headers` rule with the source `/(.*)`.");
	}
	return Object.fromEntries(
		rule.headers
			.filter(({ key }) => key !== "Content-Security-Policy" || command === "build")
			.map(({ key, value }) => [key, value]),
	);
}

/**
 * One SPA shell for each locale: `/_shell.html` for the default locale, and
 * `/<locale>/_shell.html` (for example, `/cs/_shell.html`) for the others.
 * Vercel serves a shell for each URL of a page with a dynamic path (see
 * `rewrites` in vercel.json).
 *
 * TanStack Start makes only one shell (`spa`), so the build makes the shells
 * as pages. The `X-TSS_SHELL` header tells Start to render a shell, as it does
 * for its own shell.
 *
 * - The build renders each path only one time. The hash (`#shell`) makes the
 *   shell path different from the home page (`/cs`). The server does not get
 *   the hash.
 * - Put the shells first in `pages`. The prerender server sends the files that
 *   the build already wrote. If `/cs/index.html` exists before the shell
 *   request, the shell gets the home page.
 * - The shell of Start (`spa.maskPath`) has the same path as the shell of the
 *   default locale. Start uses its own shell, at the position of this one.
 */
function localeShells() {
	return localeCodes.map((locale) => {
		const path = locale === defaultLocale ? "" : `/${locale}`;
		return {
			path: `${path || "/"}#shell`,
			prerender: {
				outputPath: `${path}/_shell`,
				autoSubfolderIndex: false,
				crawlLinks: false,
				headers: { "X-TSS_SHELL": "true" },
			},
			sitemap: { exclude: true },
		};
	});
}

/**
 * `/404.html`: the SPA shell of the default locale. Vercel sends it with status
 * 404 for each URL that matches no file and no rewrite.
 * In the browser, the router shows the not-found page in the default locale,
 * also for URLs with a locale prefix (`/cs/...`).
 * The same rules as for `localeShells` apply.
 */
function notFoundShell() {
	return {
		path: "/#404",
		prerender: {
			outputPath: "/404",
			autoSubfolderIndex: false,
			crawlLinks: false,
			headers: { "X-TSS_SHELL": "true" },
		},
		sitemap: { exclude: true },
	};
}

/** The attributes of each `<tag>` element in `html`, with lowercase names. */
function readTags(html: string, tag: string) {
	return Array.from(html.matchAll(new RegExp(`<${tag}\\s[^>]*>`, "gi")), ([element]) =>
		Object.fromEntries(
			Array.from(element.matchAll(/([\w:-]+)="([^"]*)"/g), ([, name = "", value = ""]) => [
				name.toLowerCase(),
				value.replaceAll("&amp;", "&"),
			]),
		),
	);
}

/**
 * The sitemap entry of a prerendered page, from the tags that the root route
 * writes (`$/lib/seo`). The sitemap contains a page only when its canonical URL
 * is the URL of the page and it has no `noindex`. So it does not contain the
 * SPA shells, files such as the manifest, or copies of other pages. The
 * `hreflang` links of the page become its alternate URLs.
 *
 * In a preview build, all pages have `noindex` (`seo.preview` in
 * `$/config/seo`). The sitemap ignores it there, so that you can examine the
 * sitemap in the preview.
 */
function sitemapEntry(siteUrl: string, preview: boolean) {
	return ({
		page,
		html,
	}: {
		page: { path: string; sitemap?: object | undefined };
		html: string;
	}) => {
		const links = readTags(html, "link");
		const canonical = links.find((link) => link["rel"] === "canonical")?.["href"];
		const noindex =
			!preview &&
			readTags(html, "meta").some(
				(meta) => meta["name"] === "robots" && meta["content"]?.includes("noindex"),
			);
		if (noindex || canonical !== new URL(page.path, siteUrl).href) {
			return {
				sitemap: {
					...page.sitemap,
					exclude: true,
				},
			};
		}
		const alternateRefs = links.flatMap(({ rel, hreflang, href }) =>
			rel === "alternate" && hreflang && href
				? [
						{
							hreflang,
							href,
						},
					]
				: [],
		);
		return {
			sitemap: {
				...page.sitemap,
				alternateRefs,
			},
		};
	};
}

/**
 * The mode of `pnpm analyze` (`vite build --mode analyze`). The build is the
 * same as `pnpm build`, and it also writes a bundle report (`bundleAnalyzer`).
 * It loads `.env.analyze` too, if it exists.
 */
const analyzeMode = "analyze";

/**
 * The folder of `pnpm build` (`.dist/prod`), from `outputDirectory` in
 * vercel.json (`<dir>/.output/public`). So Vercel always deploys the folder that
 * the build writes. `pnpm preview` (package.json) serves the same folder, and
 * `e2e/template/deployment.spec.ts` checks it.
 */
function getProdDir() {
	const publicDir = "/.output/public";
	const { outputDirectory } = vercelConfig;
	if (!outputDirectory.endsWith(publicDir)) {
		throw new Error(
			`\`outputDirectory\` in vercel.json must end with "${publicDir}", the folder of the public files of Nitro. It is "${outputDirectory}".`,
		);
	}
	return outputDirectory.slice(0, -publicDir.length);
}

/**
 * The folder of each command in `.dist/`. Each command has its own folder, so
 * commands can run at the same time, and they do not change the files of other
 * commands.
 *
 * - `<dir>/.output`: the output of a build. Vercel serves `<dir>/.output/public`
 *   of `pnpm build` (see `getProdDir`). `nitro preview --dir <dir>` serves
 *   `<dir>/.output` (`pnpm preview` and the E2E tests).
 * - `<dir>/.nitro`: the temporary files of Nitro.
 *
 * `APP_BUILD_DIR` sets another folder (the E2E tests use `.dist/e2e`, see
 * playwright.config.ts). Do not set it on Vercel.
 */
function getAppDir({
	command,
	mode,
	env,
}: {
	command: "build" | "serve";
	mode: string;
	env: Record<string, string>;
}) {
	if (env["APP_BUILD_DIR"]) {
		return env["APP_BUILD_DIR"];
	}
	if (command === "serve") {
		return ".dist/dev";
	}
	return mode === analyzeMode ? ".dist/analyze" : getProdDir();
}

/**
 * The bundle analyzer (Sonda). It reads the source maps of the browser files
 * and writes an HTML report to `<appDir>/sonda/`, with the size of each module
 * after tree-shaking and minification, and after GZIP and Brotli compression.
 * Only for the browser build: the server build is not sent to users.
 */
function bundleAnalyzer(appDir: string) {
	return perEnvironmentPlugin(
		"bundle-analyzer",
		(environment) =>
			environment.name === "client" &&
			sonda({
				gzip: true,
				brotli: true,
				open: true,
				outputDir: `${appDir}/sonda`,
			}),
	);
}

/** The port of `pnpm dev` and `pnpm preview` (`--port` in package.json). */
const port = 3000;

/**
 * The design system exports TypeScript source with `stylex.defineVars`, so
 * the StyleX plugin must compile it. Vite must not pre-bundle it
 * (`externalPackages`) or load it without Vite in the server build
 * (`ssr.noExternal`). The plugin finds such packages through
 * `<package>/package.json`, but the design system does not export that file.
 * `vitest.config.ts` has the same settings.
 */
const designSystem = "@frontendista/design-system";

/** A browser version in the format of Lightning CSS. */
function browserVersion(major: number, minor = 0) {
	return major * 65_536 + minor * 256;
}

/**
 * The oldest browsers of the app. The color tokens of the design system use
 * `light-dark()`, and `@frontendista/design-system/theme.css` selects the
 * theme. These browsers support `light-dark()`, so Lightning CSS keeps it. For
 * older browsers, it adds a polyfill that `data-theme` cannot control. Keep the
 * same targets as the design site of `@frontendista/design-system`.
 */
const cssTargets = {
	chrome: browserVersion(123),
	edge: browserVersion(123),
	firefox: browserVersion(120),
	safari: browserVersion(17, 5),
	ios_saf: browserVersion(17, 5),
};

type SiteEnvironment = "development" | "preview" | "production";

/**
 * The environment of the site URLs, from `VERCEL_ENV`. Vercel sets it in its
 * builds.
 *
 * - `production`: a build for the production deployment.
 * - `preview`: a build for a preview deployment (also custom environments).
 *   Its pages get `noindex` (`seo.preview` in `$/config/seo`).
 * - `development`: all commands on your computer (`pnpm dev`, `pnpm build`,
 *   `pnpm preview`, and the E2E tests), because `VERCEL_ENV` is not set there.
 */
function getSiteEnvironment(env: Record<string, string>): SiteEnvironment {
	switch (env["VERCEL_ENV"]) {
		case "production":
			return "production";
		case "preview":
			return "preview";
		default:
			return "development";
	}
}

/**
 * The origin of the site in each environment: `https://` and the host, without
 * a path or a trailing slash. Canonical URLs, `hreflang` links, Open Graph URLs,
 * `robots.txt`, and the sitemap use it. The app reads it from
 * `import.meta.env.VITE_SITE_URL` (`site.url` in `src/config/site.ts`).
 */
function getSiteUrls(env: Record<string, string>): Record<SiteEnvironment, () => string> {
	return {
		development: () => `http://localhost:${port}`,
		// The URL of the deployment. It always serves this build, also after the
		// branch gets new deployments. The branch URL (`VERCEL_BRANCH_URL`) then
		// serves another build, and deployments without Git do not have one.
		preview: () => vercelOrigin(env, "VERCEL_URL"),
		// The production domain of the Vercel project: the shortest custom domain,
		// or the `vercel.app` domain when the project has no custom domain.
		production: () => vercelOrigin(env, "VERCEL_PROJECT_PRODUCTION_URL"),
	};
}

/**
 * `https://` and the host from the Vercel system environment variable `name`.
 * These variables contain only the host.
 */
function vercelOrigin(
	env: Record<string, string>,
	name: "VERCEL_URL" | "VERCEL_PROJECT_PRODUCTION_URL",
) {
	const host = env[name];
	if (!host) {
		throw new Error(
			`\`VERCEL_ENV\` is "${env["VERCEL_ENV"]}", but \`${name}\` is not set. In the Vercel project, turn on **Automatically expose System Environment Variables** (Settings > Environment Variables).`,
		);
	}
	return `https://${host}`;
}

export default defineConfig(({ command, mode }) => {
	// The `.env` files and the process environment (all names, not only `VITE_*`).
	const env = loadEnv(mode, ".", "");
	const siteEnvironment = getSiteEnvironment(env);
	const siteUrl = getSiteUrls(env)[siteEnvironment]();
	const preview = siteEnvironment === "preview";
	const analyze = mode === analyzeMode;
	const appDir = getAppDir({
		command,
		mode,
		env,
	});
	// The site URLs are `siteUrl` and a path. With a path or a trailing slash in
	// `siteUrl`, they are not correct.
	if (new URL(siteUrl).origin !== siteUrl) {
		throw new Error(
			`The site URL must be an origin without a path or a trailing slash, for example "https://example.com". It is "${siteUrl}". See \`getSiteUrls\` in vite.config.ts.`,
		);
	}

	return {
		define: {
			"import.meta.env.VITE_SITE_URL": JSON.stringify(siteUrl),
			"import.meta.env.VITE_SITE_PREVIEW": JSON.stringify(preview),
		},
		resolve: { tsconfigPaths: true },
		// The server build must compile the design system with the StyleX plugin
		// (see `designSystem`), not load it without Vite.
		ssr: { noExternal: [designSystem] },
		// `host: true` listens on all network interfaces, so other devices on the
		// local network (for example, a phone) can open the app.
		server: {
			port,
			host: true,
		},
		// Browser files: use only the content hash as the file name (for example,
		// `assets/sgItJbUf.js`, not `assets/index-sgItJbUf.js`).
		build: {
			// The same browsers as `cssTargets`, for the CSS that Vite minifies
			// (`src/styles.css` with the theme of the design system).
			cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5", "ios17.5"],
			rolldownOptions: {
				output: {
					// All environments. The server build also writes the URLs of assets
					// (for example, `styles.css?url` in the HTML shell). These URLs must
					// be the same as the file names of the client build.
					assetFileNames: "assets/[hash][extname]",
				},
			},
		},
		environments: {
			// JavaScript for the browser only. The server build keeps its file names.
			client: {
				build: {
					// The bundle analyzer needs source maps. `hidden` writes the `.map`
					// files without a `sourceMappingURL` comment, so the JavaScript is the
					// same as in a normal build.
					sourcemap: analyze ? "hidden" : false,
					rolldownOptions: {
						output: {
							entryFileNames: "assets/[hash].js",
							chunkFileNames: "assets/[hash].js",
						},
					},
				},
			},
		},
		plugins: [
			devtools(),
			// Pin the preset. Otherwise Nitro detects Vercel and switches to the
			// `vercel` preset, which deploys a serverless function for every page
			// request. This app is a static SPA: Vercel serves only the public files
			// (see vercel.json).
			nitro({
				preset: "node-server",
				buildDir: `${appDir}/.nitro`,
				output: { dir: `${appDir}/.output` },
				// Send the same headers as Vercel from `pnpm preview` (and, without the
				// Content Security Policy, from `pnpm dev`), so the browser console and
				// the E2E tests show Content Security Policy violations before
				// deployment. Vercel does not use the Nitro server.
				// Nitro adds the headers only to the responses that it renders (all
				// pages in `pnpm dev`, and URLs without a file in `pnpm preview`). It does
				// not add them to static files: prerendered pages, `assets/`, and the
				// files of `public/`. So the other rules of vercel.json are not copied
				// here. `e2e/template/deployment.spec.ts` checks them in vercel.json.
				routeRules: { "/**": { headers: vercelGlobalHeaders(command) } },
			}),
			// Compiles StyleX (`stylex.create`) and writes its CSS. The build adds the
			// CSS to the CSS file of `src/styles.css`. Vite minifies that file before
			// the plugin adds the StyleX CSS, so the plugin minifies it. `pnpm dev`
			// serves the CSS at `/virtual:stylex.css` (see `src/routes/__root.tsx`).
			stylex({
				dev: command === "serve",
				lightningcssOptions: {
					minify: command === "build",
					targets: cssTargets,
				},
				externalPackages: [designSystem],
			}),
			// Compiles the Lingui macros and the catalogs (`*.po`).
			lingui({ macroTransform: true }),
			tanstackStart({
				spa: {
					enabled: true,
					// The same path as the default-locale shell (see `localeShells`).
					maskPath: "/#shell",
				},
				// The build prerenders the pages that it finds from the home page: the
				// links in the pages, also the links of the language switcher. Pages
				// with dynamic paths (`/posts/$id`) use the SPA shells.
				prerender: {
					enabled: true,
					crawlLinks: true,
					onSuccess: sitemapEntry(siteUrl, preview),
				},
				// The build writes `/sitemap.xml` with the prerendered pages (see
				// `sitemapEntry`).
				sitemap: { host: siteUrl },
				pages: [
					...localeShells(),
					notFoundShell(),
					{ path: "/" },
					{ path: "/manifest.webmanifest" },
					{ path: "/robots.txt" },
					{ path: "/llms.txt" },
				],
			}),
			// After `tanstackStart()`, as the TanStack Start docs require.
			viteReact(),
			analyze && bundleAnalyzer(appDir),
		],
	};
});
