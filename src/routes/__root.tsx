import { themeScript } from "@frontendista/design-system/theme";
import { colors } from "@frontendista/design-system/tokens.stylex";
import type { I18n } from "@lingui/core";
import { useLingui } from "@lingui/react/macro";
import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import {
	HeadContent,
	ScriptOnce,
	Scripts,
	createRootRouteWithContext,
} from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import * as stylex from "@stylexjs/stylex";

import { ErrorPage } from "$/components/layout/error-page";
import { NotFoundPage, notFoundTitle } from "$/components/layout/not-found-page";
import { RouteAnnouncer } from "$/components/layout/route-announcer";
import { SkipLink } from "$/components/layout/skip-link";
import { site } from "$/config/site";
import { activateLocale, getPathLocale, getTextDirection } from "$/lib/i18n";
import { MotionProvider } from "$/lib/motion";
import { getSeoTags, isNotFound } from "$/lib/seo";
import styleCss from "$/styles.css?url";
import type { ParentComponent } from "$/types/component";

/**
 * StyleX in `pnpm dev` (the build adds the StyleX CSS to the CSS file of
 * `src/styles.css`). The StyleX plugin serves the CSS of all compiled files at
 * `/virtual:stylex.css`. Its runtime gets the CSS again after a file changes.
 * The plugin cannot add these tags itself: TanStack Start renders the HTML.
 */
const stylexDev = import.meta.env.DEV
	? {
			links: [
				{
					rel: "stylesheet",
					href: "/virtual:stylex.css",
				},
			],
			scripts: [
				{
					type: "module",
					src: "/@id/virtual:stylex:runtime",
				},
			],
		}
	: {
			links: [],
			scripts: [],
		};

const styles = stylex.create({
	/**
	 * The theme comes from `@frontendista/design-system/theme.css` (see
	 * `src/styles.css`): dark by default, light with `prefers-color-scheme:
	 * light`, or the theme that the user selects (`data-theme`, see
	 * `ThemeSwitcher`). Do not set `colorScheme` here: it can override
	 * `data-theme`. Keep `site.themeColor` equal to the background.
	 */
	page: {
		backgroundColor: colors.background,
		color: colors.contentPrimary,
	},
});

export interface RouterContext {
	queryClient: QueryClient;
	/** The Lingui instance of this router. Use it outside components (`head`, loaders). */
	i18n: I18n;
}

/**
 * The HTML document. `children` is the content of the matched route (the root
 * route has no `component`, so the router renders an `<Outlet />`). Declared
 * before `Route`, because `Route` uses it when the module loads.
 */
const RootDocument: ParentComponent = ({ children }) => {
	const { i18n } = useLingui();
	return (
		// `translate="no"`: browsers do not offer to translate the app. The app has
		// its own translations (language switcher), and a browser translation changes
		// the DOM that React controls.
		// `suppressHydrationWarning`: the theme script adds `data-theme` before
		// hydration. It applies only to the attributes of `<html>`, not to its
		// children.
		<html
			lang={i18n.locale}
			dir={getTextDirection(i18n.locale)}
			translate="no"
			suppressHydrationWarning
			{...stylex.props(styles.page)}
		>
			<head>
				<HeadContent />
				{/*
				 * Here, not in `head`: `HeadContent` keeps only one meta tag for each
				 * `name`. The browser uses the first tag that matches.
				 */}
				<meta
					name="theme-color"
					media="(prefers-color-scheme: light)"
					content={site.themeColor.light}
				/>
				<meta name="theme-color" content={site.themeColor.dark} />
				{/*
				 * After the `theme-color` tags. Before the first paint, it shows the
				 * theme that the user saved (`ThemeSwitcher`), and it keeps the
				 * `theme-color` tags equal to the theme. `ScriptOnce` renders it only
				 * on the server, so React does not hydrate it.
				 */}
				<ScriptOnce>{themeScript}</ScriptOnce>
			</head>
			<body>
				<SkipLink />
				<MotionProvider>{children}</MotionProvider>
				<TanStackRouterDevtools position="bottom-left" />
				<ReactQueryDevtools buttonPosition="bottom-right" />
				<RouteAnnouncer />
				<Scripts />
			</body>
		</html>
	);
};

export const Route = createRootRouteWithContext<RouterContext>()({
	// The server renders each page in the locale of its URL. In the browser, the
	// router loads the catalog before hydration (`hydrate` in `src/router.tsx`).
	beforeLoad: ({ context, location }) =>
		activateLocale(context.i18n, getPathLocale(location.publicHref)),
	// Link previews (Open Graph, X) read the prerendered HTML, because crawlers do
	// not run JavaScript. Pages that the build does not prerender use the SPA
	// shell of their locale, so they get these tags.
	head: ({ match: { context }, matches }) => {
		const { i18n } = context;
		// Canonical URL, `hreflang` links, `noindex`, `og:locale`, and structured
		// data (see `$/lib/seo`). Pages set their title and description with
		// `getPageMeta` from `$/lib/seo`.
		const seo = getSeoTags(matches, i18n);
		return {
			meta: [
				{ charSet: "utf-8" },
				// `viewport-fit=cover` lets the page use the full screen on phones with a
				// notch or rounded corners. `src/styles.css` keeps the content inside the
				// safe area. Do not add `maximum-scale` or `user-scalable=no`: users must
				// be able to zoom.
				{
					name: "viewport",
					content: "width=device-width, initial-scale=1, viewport-fit=cover",
				},
				// A page sets its own title (`getPageMeta`). The not-found page has no
				// route, so the root route sets its title.
				{
					title: isNotFound(matches)
						? `${i18n._(notFoundTitle)} | ${i18n._(site.name)}`
						: i18n._(site.name),
				},
				{
					name: "description",
					content: i18n._(site.description),
				},
				// Chrome reads this tag, not only `translate="no"` on `<html>`. Google
				// Search then also does not offer a translation of the page.
				{
					name: "google",
					content: "notranslate",
				},
				// Name on the iOS home screen. Without it, iOS uses the document title of
				// the page that the user adds.
				{
					name: "apple-mobile-web-app-title",
					content: i18n._(site.shortName),
				},
				{
					property: "og:type",
					content: "website",
				},
				{
					property: "og:site_name",
					content: i18n._(site.name),
				},
				{
					property: "og:title",
					content: i18n._(site.name),
				},
				{
					property: "og:description",
					content: i18n._(site.description),
				},
				{
					property: "og:image",
					content: `${site.url}/og-image.png`,
				},
				{
					property: "og:image:type",
					content: "image/png",
				},
				{
					property: "og:image:width",
					content: "1200",
				},
				{
					property: "og:image:height",
					content: "630",
				},
				{
					property: "og:image:alt",
					content: i18n._(site.name),
				},
				{
					name: "twitter:card",
					content: "summary_large_image",
				},
				...seo.meta,
			],
			links: [
				{
					rel: "stylesheet",
					href: styleCss,
				},
				...stylexDev.links,
				{
					rel: "icon",
					href: "/favicon.ico",
					sizes: "32x32",
				},
				{
					rel: "icon",
					href: "/icon.svg",
					type: "image/svg+xml",
				},
				{
					rel: "apple-touch-icon",
					href: "/apple-touch-icon.png",
				},
				{
					rel: "manifest",
					href: "/manifest.webmanifest",
				},
				{
					rel: "sitemap",
					type: "application/xml",
					href: "/sitemap.xml",
				},
				...seo.links,
			],
			scripts: [...seo.scripts, ...stylexDev.scripts],
		};
	},
	shellComponent: RootDocument,
	notFoundComponent: NotFoundPage,
	errorComponent: ErrorPage,
});
