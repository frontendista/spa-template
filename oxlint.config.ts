import { defineConfig } from "oxlint";
import base from "@frontendista/config/oxlint";
import react from "@frontendista/config/oxlint/react";
import vitest from "@frontendista/config/oxlint/vitest";

// The shared rules are in `@frontendista/config`. Do not change them here.
// This file has only the rules that depend on the structure of this project.

// The overrides below repeat these paths, because an override replaces the
// options.
const restrictedPaths = [
	{
		name: "motion/react",
		importNames: ["motion"],
		message:
			'Use `import * as m from "motion/react-m"` and `m.div`. `LazyMotion strict` (src/lib/motion.tsx) throws for `motion`.',
	},
	{
		name: "framer-motion",
		message: 'Import from "motion/react" or "motion/react-m".',
	},
	{
		name: "@lingui/core/macro",
		importNames: ["t"],
		message:
			"`t` uses the global Lingui instance, which has no locale. Use `useLingui` in components, or `msg` and `context.i18n._()` outside components.",
	},
];

export default defineConfig({
	extends: [base, react, vitest],
	rules: {
		// Test file names: `*.int.test.ts(x)` for integration tests and
		// `e2e/**/*.spec.ts` for E2E tests.
		"vitest/consistent-test-filename": [
			"error",
			{
				pattern: "\\.int\\.test\\.tsx?$|/e2e/.+\\.spec\\.ts$",
			},
		],
		"no-restricted-imports": ["error", { paths: restrictedPaths }],
	},
	overrides: [
		{
			// The code splitter of TanStack Router moves the route component to
			// another chunk, but not a `X.displayName = …` statement. The page then
			// fails with "X is not defined".
			files: ["src/routes/**"],
			rules: { "react/display-name": "off" },
		},
		{
			// Build scripts run in Node.js, not in the browser. They write their
			// progress to the console.
			files: ["scripts/**"],
			env: {
				browser: false,
				node: true,
			},
			rules: { "no-console": "off" },
		},
		{
			// Shared folders do not import from features or routes.
			files: [
				"src/components/**",
				"src/config/**",
				"src/hooks/**",
				"src/lib/**",
				"src/types/**",
				"src/utils/**",
			],
			rules: {
				"no-restricted-imports": [
					"error",
					{
						paths: restrictedPaths,
						patterns: [
							{
								group: ["$/features/**", "$/routes/**"],
								message: "Shared folders must not import from features or routes.",
							},
						],
					},
				],
			},
		},
		{
			// Features do not import from routes. Compose features in routes instead.
			files: ["src/features/**"],
			rules: {
				"no-restricted-imports": [
					"error",
					{
						paths: restrictedPaths,
						patterns: [
							{
								group: ["$/routes/**"],
								message: "Features must not import from routes. Compose features in routes.",
							},
						],
					},
				],
			},
		},
	],
	// oxlint (checked with 1.97) does not take `env` from the configurations in
	// `extends`, so set the environments of the presets (browser globals) here
	// again.
	env: {
		...base.env,
		...react.env,
	},
	// The route tree that the TanStack Router plugin generates.
	ignorePatterns: ["src/routeTree.gen.ts"],
});
