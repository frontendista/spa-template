import { msg } from "@lingui/core/macro";

/**
 * Site identity for the HTML head, Open Graph tags, and the web app manifest.
 * Change these values in each new project. Keep `scripts/og-image.html` in
 * sync with them.
 *
 * `name`, `shortName`, and `description` are messages: translate them in the
 * catalogs (`src/locales/`), and show them with `i18n._(site.name)`. The build
 * writes them to the web app manifest (`src/routes/manifest[.]webmanifest.ts`),
 * so do not change their ids.
 */
export const site = {
	name: msg({
		id: "site.name",
		message: "SPA Template",
		comment: "Name of the app: page titles, link previews, and the installed app.",
	}),
	/**
	 * Name under the icon on the home screen. Use 12 characters or less (also
	 * in the translations), so that the operating system does not cut it.
	 */
	shortName: msg({
		id: "site.shortName",
		message: "SPA Template",
		comment: "Name under the app icon on the home screen. 12 characters or less.",
	}),
	description: msg({
		id: "site.description",
		message: "A single-page app built with React and TanStack.",
		comment: "One sentence about the app: search results, link previews, and app stores.",
	}),
	/**
	 * Origin of the site in the current environment, without a trailing slash.
	 * The production origin is the production domain of the Vercel project. The
	 * origins of all environments are in `getSiteUrls` in `vite.config.ts`.
	 */
	url: import.meta.env.VITE_SITE_URL,
	/**
	 * Colors of the browser UI: the title bar of the installed app, and the
	 * toolbar of mobile browsers. Use the background color of the page
	 * (`colors.background` of `@frontendista/design-system`: `palette.black`, and
	 * `palette.paper` with `prefers-color-scheme: light`), so the title bar
	 * looks like a part of the page. When the user selects a theme, `themeScript`
	 * of `@frontendista/design-system/theme` gives the browser UI the color of
	 * that theme (see `src/routes/__root.tsx`). The web app manifest has one
	 * color, so it uses `dark` for `theme_color` and `background_color`
	 * (`src/routes/manifest[.]webmanifest.ts`): dark is the default.
	 */
	themeColor: {
		dark: "#000000",
		light: "#faf8fa",
	},
};
