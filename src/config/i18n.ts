/**
 * The name of each locale in that language, for the language switcher.
 *
 * To add a locale, add its name here, run `pnpm i18n:extract`, and translate
 * its catalog (`src/locales/<locale>/messages.po`). To remove a locale, also
 * remove its folder in `src/locales/`.
 */
export const localeNames = {
	en: "English",
	cs: "Čeština",
	he: "עברית",
} as const satisfies Record<string, string>;

export type Locale = keyof typeof localeNames;

/** `true` when `value` is the code of a locale of the app. */
export function isLocale(value: string): value is Locale {
	return Object.hasOwn(localeNames, value);
}

/** The codes of the locales, in the order of `localeNames`. */
export const localeCodes = Object.keys(localeNames).filter(isLocale);

/**
 * The source locale: the text in the code is in this language. Its URLs have
 * no prefix (`/about`). The URLs of the other locales start with the locale
 * (`/cs/about`).
 */
export const defaultLocale: Locale = "en";
