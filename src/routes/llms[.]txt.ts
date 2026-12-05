import { createFileRoute } from "@tanstack/react-router";

import { defaultLocale } from "$/config/i18n";
import { site } from "$/config/site";
import { activateLocale, createI18n } from "$/lib/i18n";

/**
 * `/llms.txt`: a curated Markdown guide to the site for LLMs
 * (https://llmstxt.org), in the default locale. It has only the required
 * parts: the site name (`#`) and the site description (`>`).
 *
 * When the project has content that helps an LLM, add it after the
 * description: paragraphs with details, and `##` sections with lists of links
 * to the important pages and sources. Put the links that an LLM can skip in a
 * `## Optional` section. Do not list all pages: the sitemap does that.
 */
async function createLlmsTxt() {
	const i18n = createI18n();
	await activateLocale(i18n, defaultLocale);
	return `# ${i18n._(site.name)}\n\n> ${i18n._(site.description)}\n`;
}

// The build prerenders this route to a static file (`pages` in
// `vite.config.ts`), because it needs the catalogs.
export const Route = createFileRoute("/llms.txt")({
	server: {
		handlers: {
			GET: async () =>
				new Response(await createLlmsTxt(), {
					headers: { "Content-Type": "text/plain; charset=utf-8" },
				}),
		},
	},
});
