import { lingui } from "@lingui/vite-plugin";
import stylex from "@stylexjs/unplugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Separate from vite.config.ts, so tests do not load the TanStack Start,
// Nitro, and devtools plugins. @vitejs/plugin-react compiles the JSX, the
// Lingui plugin compiles the macros and the catalogs, and the StyleX plugin
// compiles `stylex.create`.
// Vitest runs integration tests only. Do not add unit tests.

/** The StyleX plugin must compile the design system (see `vite.config.ts`). */
const designSystem = "@frontendista/design-system";

export default defineConfig({
	plugins: [
		stylex({ externalPackages: [designSystem] }),
		lingui({ macroTransform: true }),
		viteReact(),
	],
	resolve: { tsconfigPaths: true },
	test: {
		environment: "jsdom",
		server: { deps: { inline: [designSystem] } },
		include: ["src/**/*.int.test.{ts,tsx}"],
		setupFiles: ["./src/test/setup.ts"],
		passWithNoTests: true,
	},
});
