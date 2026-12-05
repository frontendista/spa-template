import { createFileRoute } from "@tanstack/react-router";

import { site } from "$/config/site";

// `/robots.txt`: allows all crawlers and links to the sitemap. The build
// prerenders it to a static file (`pages` in `vite.config.ts`), because the
// `Sitemap` line needs the absolute site URL. Keep `Allow: /` also when
// `seo.noindex` is `true`: a crawler that cannot read a page does not see its
// `noindex`, and can keep the URL in its index.
export const Route = createFileRoute("/robots.txt")({
	server: {
		handlers: {
			GET: () =>
				new Response(`User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`, {
					headers: { "Content-Type": "text/plain; charset=utf-8" },
				}),
		},
	},
});
