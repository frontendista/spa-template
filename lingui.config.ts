import { defineConfig } from "@lingui/cli";
import { formatter } from "@lingui/format-po";

import { defaultLocale, localeCodes } from "./src/config/i18n";

// Lingui (https://lingui.dev). `pnpm i18n:extract` finds the messages in `src/`
// and writes one catalog for each locale. The Lingui Vite plugin compiles a
// catalog when the app imports it (see `src/lib/i18n.ts`).
export default defineConfig({
	sourceLocale: defaultLocale,
	locales: localeCodes,
	// A message without a translation shows the text of the source locale.
	fallbackLocales: { default: defaultLocale },
	catalogs: [
		{
			path: "<rootDir>/src/locales/{locale}/messages",
			include: ["<rootDir>/src"],
		},
	],
	// Without origins (the `#:` file references), a catalog changes only when a
	// message changes, not when a file moves.
	format: formatter({ origins: false }),
});
