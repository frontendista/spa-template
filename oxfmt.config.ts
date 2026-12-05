import { defineConfig } from "oxfmt";
import config from "@frontendista/config/oxfmt";

// The shared format rules are in `@frontendista/config`. Do not change them here.
export default defineConfig({
	...config,
	// The route tree that the TanStack Router plugin generates.
	ignorePatterns: [...(config.ignorePatterns ?? []), "src/routeTree.gen.ts"],
});
