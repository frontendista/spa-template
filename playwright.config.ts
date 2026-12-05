import { defineConfig, devices } from "@playwright/test";

const port = 4173;

/**
 * The folder of the E2E build (`APP_BUILD_DIR`, see `getAppDir` in
 * vite.config.ts). It is not the folder of `pnpm build`, so a `pnpm build` at
 * the same time cannot change the files of the server that the tests use.
 */
const buildDir = ".dist/e2e";

export default defineConfig({
	testDir: "./e2e",
	testMatch: "**/*.spec.ts",
	// The results of the tests (traces, screenshots, `.last-run.json`) are in the
	// folder of the E2E build, not in the root of the project.
	outputDir: `${buildDir}/test-results`,
	fullyParallel: true,
	// Fail when a test uses `test.only`. Use `pnpm test:e2e:ui` to run one test.
	forbidOnly: true,
	// CI: annotations on the pull request, and an HTML report with the traces
	// that the workflow uploads when a test fails (.github/workflows/ci.yml).
	reporter: process.env["CI"] ? [["github"], ["dot"], ["html", { open: "never" }]] : "list",
	use: {
		baseURL: `http://localhost:${port}`,
		trace: "retain-on-failure",
	},
	// All tests run on a desktop and on a phone (touch, small screen, mobile user
	// agent). Both projects use Chromium, so no other browser is necessary.
	projects: [
		{
			name: "chromium",
			use: { ...devices["Desktop Chrome"] },
		},
		{
			name: "mobile-chromium",
			use: { ...devices["Pixel 7"] },
		},
	],
	// Test the production build, not the dev server.
	// - `--bypass-lock`: Vite does not start a second build of the same project.
	//   The E2E build has its own folders, so it can run at the same time as
	//   `pnpm build`.
	// - `nitro preview --dir`: serves `<dir>/.output`, the same as `pnpm preview`
	//   for `.dist/prod`.
	// The tests use their own port, so they also run while you have `pnpm dev`
	// or `pnpm preview` open.
	webServer: {
		command: `pnpm build --bypass-lock && pnpm exec nitro preview --dir ${buildDir} --port ${port}`,
		env: { APP_BUILD_DIR: buildDir },
		url: `http://localhost:${port}`,
		timeout: 120_000,
	},
});
