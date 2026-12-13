import type { I18n, MessageDescriptor } from "@lingui/core";
import { type AnyRouteMatch, rootRouteId } from "@tanstack/react-router";

import { type Locale, defaultLocale, isLocale, localeCodes } from "$/config/i18n";
import { seo } from "$/config/seo";
import { site } from "$/config/site";
import { localizePath } from "$/lib/i18n";

/** The active locale of `i18n`, or the default locale. */
function getLocale(i18n: I18n): Locale {
	return isLocale(i18n.locale) ? i18n.locale : defaultLocale;
}

/**
 * The Open Graph locale (`language_TERRITORY`) of `locale`, with the most
 * likely territory of the language: `en` → `en_US`, `cs` → `cs_CZ`.
 */
function getOpenGraphLocale(locale: Locale) {
	const { language, region } = new Intl.Locale(locale).maximize();
	return region ? `${language}_${region}` : language;
}

/**
 * `true` when the router shows the not-found page: a URL that matches no route
 * matches only the root route, and a loader that throws `notFound()` sets the
 * status of its match.
 */
export function isNotFound(matches: AnyRouteMatch[]) {
	const page = matches.at(-1);
	return page?.routeId === rootRouteId || matches.some((match) => match.status === "notFound");
}

/**
 * The search engine tags of the current page, for the `head` of the root
 * route. Page routes add only their title and description (`getPageMeta`).
 *
 * - All pages and SPA shells: `og:locale`.
 * - All pages and SPA shells when `seo.noindex` (`$/config/seo`) is `true`:
 *   `noindex` and no other tags, as for the not-found page.
 * - All pages and SPA shells of a preview build (`seo.preview`): `noindex`.
 *   The other tags do not change.
 * - Not-found page: `noindex`, so that search engines do not add it to their
 *   index. For a URL that matches no file and no rewrite, Vercel sends
 *   `/404.html` (the prerendered not-found page, with `noindex` in its HTML)
 *   with status 404. For a dynamic path whose loader throws `notFound()`,
 *   Vercel sends the SPA shell of the locale with status 200, and Google reads
 *   the `noindex` that JavaScript adds.
 * - SPA shell: no other tags. One shell is the HTML of many URLs, so it has no
 *   URL of its own. After the page loads in the browser, the router adds the
 *   tags.
 * - Other pages: the canonical URL (`canonical`, `og:url`) and the URL of the
 *   page in each locale (`alternate` with `hreflang`). `x-default` is the URL
 *   in the default locale. The build reads these tags to write
 *   `/sitemap.xml` (`sitemapEntry` in `vite.config.ts`).
 * - Home page: also `WebSite` structured data. Google shows its `name` as the
 *   site name in the search results.
 */
export function getSeoTags(matches: AnyRouteMatch[], i18n: I18n) {
	const locale = getLocale(i18n);
	const ogLocale = {
		property: "og:locale",
		content: getOpenGraphLocale(locale),
	};
	const noindex = {
		name: "robots",
		content: "noindex",
	};
	// The tags of all pages: `og:locale`, and `noindex` in a preview build.
	const common = seo.preview ? [ogLocale, noindex] : [ogLocale];
	const page = matches.at(-1);
	// The site is not indexable (`seo.noindex`), or the page is not found.
	if (seo.noindex || !page || isNotFound(matches)) {
		return {
			meta: [ogLocale, noindex],
			links: [],
			scripts: [],
		};
	}
	// An error page has no tags. In the SPA shell, the server renders only the
	// root route: the other matches have `ssr: false`.
	if (matches.some((match) => match.status !== "success" || match.ssr === false)) {
		return {
			meta: common,
			links: [],
			scripts: [],
		};
	}

	// The path without the locale prefix, the search, and a trailing slash.
	const path = page.pathname.replace(/(.)\/+$/, "$1");
	const url = (target: Locale) => `${site.url}${localizePath(path, target)}`;
	// `WebSite` structured data. The router writes `children` as raw HTML, so
	// `<` is escaped: a translated name cannot close the `<script>` element.
	const webSite = {
		type: "application/ld+json",
		children: JSON.stringify({
			"@context": "https://schema.org",
			"@type": "WebSite",
			name: i18n._(site.name),
			url: url(locale),
			inLanguage: locale,
		}).replaceAll("<", "\\u003c"),
	};

	return {
		meta: [
			...common,
			{
				property: "og:url",
				content: url(locale),
			},
		],
		links: [
			{
				rel: "canonical",
				href: url(locale),
			},
			...localeCodes.map((target) => ({
				rel: "alternate",
				hrefLang: target,
				href: url(target),
			})),
			{
				rel: "alternate",
				hrefLang: "x-default",
				href: url(defaultLocale),
			},
		],
		scripts: path === "/" ? [webSite] : [],
	};
}

/**
 * The title and the description of a page, for the `head` of its route. The
 * root route has the defaults (the site name and the site description), so a
 * page without a description uses the site description.
 *
 * - `<title>`: `<title> | <site name>`.
 * - `og:title`: `<title>` only, because `og:site_name` has the site name.
 * - `description` and `og:description`: `<description>`.
 *
 * Write one description for each page: one or two sentences, 50–160 characters.
 * Search engines show it under the title.
 */
export function getPageMeta(
	i18n: I18n,
	page: { title: MessageDescriptor; description?: MessageDescriptor },
) {
	const title = i18n._(page.title);
	const description = page.description && i18n._(page.description);
	return [
		{ title: `${title} | ${i18n._(site.name)}` },
		{
			property: "og:title",
			content: title,
		},
		...(description
			? [
					{
						name: "description",
						content: description,
					},
					{
						property: "og:description",
						content: description,
					},
				]
			: []),
	];
}
