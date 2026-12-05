import { createFileRoute } from "@tanstack/react-router";

import { type Locale, defaultLocale, localeCodes } from "$/config/i18n";
import manifest from "$/config/manifest.json";
import { site } from "$/config/site";
import { activateLocale, createI18n, getTextDirection } from "$/lib/i18n";

/** The manifest fields that come from the catalogs (see `translate`). */
const fields = ["name", "short_name", "description"] as const;

type Field = (typeof fields)[number];

interface LocalizedValue {
	value: string;
	lang: string;
	dir: string;
}

/** The values of `fields` in `locale`. */
async function translate(locale: Locale): Promise<Record<Field, string>> {
	const i18n = createI18n();
	await activateLocale(i18n, locale);
	return {
		name: i18n._(site.name),
		short_name: i18n._(site.shortName),
		description: i18n._(site.description),
	};
}

/**
 * The web app manifest: `src/config/manifest.json`, with `fields` in the
 * default locale, and their translations in `<field>_localized`. Browsers that
 * support manifest localization (Chrome and Edge 148 and later) show the
 * language of the user.
 *
 * `theme_color` and `background_color` are `site.themeColor.dark`, the page
 * background in the default (dark) color scheme. Do not add them to
 * `src/config/manifest.json`.
 */
async function createWebManifest() {
	const base = await translate(defaultLocale);
	const localized: Record<`${Field}_localized`, Record<string, LocalizedValue>> = {
		name_localized: {},
		short_name_localized: {},
		description_localized: {},
	};
	for (const locale of localeCodes) {
		if (locale === defaultLocale) {
			continue;
		}
		const values = await translate(locale);
		for (const field of fields) {
			// A message without a translation has the text of the default locale.
			if (values[field] !== base[field]) {
				localized[`${field}_localized`][locale] = {
					value: values[field],
					lang: locale,
					dir: getTextDirection(locale),
				};
			}
		}
	}

	return {
		...base,
		lang: defaultLocale,
		dir: getTextDirection(defaultLocale),
		...manifest,
		theme_color: site.themeColor.dark,
		background_color: site.themeColor.dark,
		...localized,
	};
}

// `/manifest.webmanifest`. The build prerenders it to a static file (`pages` in
// `vite.config.ts`), so it has the translations of the catalogs.
export const Route = createFileRoute("/manifest.webmanifest")({
	server: {
		handlers: {
			GET: async () =>
				Response.json(await createWebManifest(), {
					headers: { "Content-Type": "application/manifest+json" },
				}),
		},
	},
});
