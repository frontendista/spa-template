import { createRouter as createTanStackRouter } from "@tanstack/react-router";

import { PendingPage } from "$/components/layout/pending-page";
import type { Locale } from "$/config/i18n";
import {
	activateLocale,
	createI18n,
	delocalizePath,
	getPathLocale,
	localizePath,
	redirectToPreferredLocale,
} from "$/lib/i18n";
import { AppProviders } from "$/lib/providers";
import { createQueryClient } from "$/lib/query-client";
import { routeTree } from "$/routeTree.gen";

export function getRouter() {
	const queryClient = createQueryClient();
	const i18n = createI18n();

	const router = createTanStackRouter({
		routeTree,
		context: {
			queryClient,
			i18n,
		},
		Wrap: ({ children }) => (
			<AppProviders i18n={i18n} queryClient={queryClient}>
				{children}
			</AppProviders>
		),
		// The routes do not know the locale prefix. `input` removes it from the URL
		// (`/cs/about` → `/about`). `output` adds the prefix of the current URL to
		// each link (`/about` → `/cs/about`).
		rewrite: {
			input: ({ url }) => {
				url.pathname = delocalizePath(url.pathname);
				return url;
			},
			output: ({ url }) => {
				url.pathname = localizePath(url.pathname, getPathLocale(router.latestLocation.publicHref));
				return url;
			},
		},
		// The server renders the page in the locale of the URL (see the root route).
		// The browser loads the same catalog before React hydrates the page, so the
		// text is the same.
		dehydrate: (): { locale: Locale } => ({
			locale: getPathLocale(router.latestLocation.publicHref),
		}),
		// On `/`, the browser can load the home page of the preferred locale
		// instead. Then this page does not hydrate (the promise does not resolve).
		hydrate: ({ locale }) =>
			redirectToPreferredLocale() ? new Promise<void>(() => {}) : activateLocale(i18n, locale),
		scrollRestoration: true,
		defaultPreload: "intent",
		// TanStack Query caches the data, so the router does not keep preloaded
		// data. See `staleTime` in `$/lib/query-client`.
		defaultPreloadStaleTime: 0,
		defaultPendingComponent: PendingPage,
	});

	return router;
}
