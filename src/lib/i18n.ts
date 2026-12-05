import { type I18n, type Messages, setupI18n } from "@lingui/core";

import { type Locale, defaultLocale, isLocale } from "$/config/i18n";

// The Lingui Vite plugin compiles each catalog when the app imports it. Each
// locale is a separate chunk, so the browser loads only the active locale.
const catalogs = import.meta.glob<{ messages: Messages }>("/src/locales/*/messages.po");

/**
 * A new Lingui instance. Each router has its own instance (see
 * `src/router.tsx`), so pages that the server renders at the same time do not
 * share a locale.
 */
export function createI18n() {
	return setupI18n();
}

/** Loads the catalog of `locale` and makes it the active locale of `i18n`. */
export async function activateLocale(i18n: I18n, locale: Locale) {
	if (i18n.locale === locale) {
		return;
	}
	const load = catalogs[`/src/locales/${locale}/messages.po`];
	if (!load) {
		throw new Error(`No catalog for the locale "${locale}". Run \`pnpm i18n:extract\`.`);
	}
	const { messages } = await load();
	i18n.loadAndActivate({
		locale,
		messages,
	});
}

/** The locale of a public URL path: its locale prefix, or the default locale. */
export function getPathLocale(path: string): Locale {
	const segment = path.split(/[/?#]/)[1] ?? "";
	return isLocale(segment) ? segment : defaultLocale;
}

/** Adds the prefix of `locale` to an app path (`/about` → `/cs/about`). */
export function localizePath(path: string, locale: Locale) {
	if (locale === defaultLocale) {
		return path;
	}
	return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** Removes the locale prefix from a public URL path (`/cs/about` → `/about`). */
export function delocalizePath(path: string) {
	const locale = getPathLocale(path);
	if (locale === defaultLocale) {
		return path;
	}
	return path.slice(locale.length + 1) || "/";
}

/** The languages that are written from right to left. */
const rtlLanguages = new Set(["ar", "dv", "fa", "he", "ks", "ku", "ps", "sd", "ug", "ur", "yi"]);

interface TextInfo {
	direction?: string;
}

/**
 * The text direction of `locale`. It uses the text info of `Intl.Locale`, or
 * else (in browsers without it, for example Firefox) the list of right-to-left
 * languages.
 */
export function getTextDirection(locale: string): "ltr" | "rtl" {
	try {
		const intlLocale: Intl.Locale & { getTextInfo?: () => TextInfo; textInfo?: TextInfo } =
			new Intl.Locale(locale);
		const direction = intlLocale.getTextInfo?.().direction ?? intlLocale.textInfo?.direction;
		if (direction === "ltr" || direction === "rtl") {
			return direction;
		}
	} catch {
		// `locale` is not a valid language tag. Use the list.
	}
	const language = locale.split("-")[0]?.toLowerCase() ?? "";
	return rtlLanguages.has(language) ? "rtl" : "ltr";
}

const preferenceKey = "locale";

/**
 * Saves the locale that the user selected. Then the home page (`/`) opens in
 * this locale (see `redirectToPreferredLocale`).
 */
export function savePreferredLocale(locale: Locale) {
	try {
		localStorage.setItem(preferenceKey, locale);
	} catch {
		// Storage is not available (for example, it is blocked). Do not save.
	}
}

/**
 * The locale for the home page: the saved locale, or else the first browser
 * language that the app has (`cs-CZ` → `cs`), or else the default locale.
 */
function getPreferredLocale(): Locale {
	let saved: string | null = null;
	try {
		saved = localStorage.getItem(preferenceKey);
	} catch {
		// Storage is not available. Use the browser languages.
	}
	if (saved && isLocale(saved)) {
		return saved;
	}
	for (const language of navigator.languages) {
		const base = language.split("-")[0]?.toLowerCase() ?? "";
		if (isLocale(base)) {
			return base;
		}
	}
	return defaultLocale;
}

/**
 * On the home page without a locale prefix (`/`), opens the home page of the
 * preferred locale (for example, `/cs`). Other URLs always keep their locale.
 * Returns `true` when the browser loads the other page.
 */
export function redirectToPreferredLocale() {
	if (window.location.pathname !== "/") {
		return false;
	}
	const locale = getPreferredLocale();
	if (locale === defaultLocale) {
		return false;
	}
	const { search, hash } = window.location;
	window.location.replace(`${localizePath("/", locale)}${search}${hash}`);
	return true;
}
