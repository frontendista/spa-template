/** Search engine settings for all pages (see `getSeoTags` in `$/lib/seo`). */
export const seo = {
	/**
	 * `true` (`VITE_NOINDEX=true` at build time): the site is not indexable. All
	 * pages get `noindex` and no other SEO tags, so the sitemap is empty.
	 */
	noindex: import.meta.env.VITE_NOINDEX === "true",
	/**
	 * `true` in a Vercel preview build: all pages get `noindex`. They keep the
	 * other tags, and the sitemap keeps its pages, so that you can examine them.
	 */
	preview: import.meta.env.VITE_SITE_PREVIEW,
};
