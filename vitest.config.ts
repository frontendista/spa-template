import { lingui } from "@lingui/vite-plugin";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Separate from vite.config.ts, so tests do not load the TanStack Start,
// Nitro, and devtools plugins. @vitejs/plugin-react compiles the JSX, and
// the Lingui plugin compiles the macros and the catalogs.
// Vitest runs integration tests only. Do not add unit tests.
export default defineConfig({
	plugins: [lingui({ macroTransform: true }), viteReact()],
	resolve: { tsconfigPaths: true },
	test: {
		environment: "jsdom",
		include: ["src/**/*.int.test.{ts,tsx}"],
		setupFiles: ["./src/test/setup.ts"],
		passWithNoTests: true,
	},
});
