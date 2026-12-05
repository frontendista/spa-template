// Types for the environment variables in `import.meta.env`.
interface ImportMetaEnv {
	/**
	 * Origin of the site in the current environment, without a trailing slash,
	 * for example `https://example.com`. `vite.config.ts` sets it (`getSiteUrls`).
	 */
	readonly VITE_SITE_URL: string;
	/**
	 * `true` in a Vercel preview build. `vite.config.ts` sets it
	 * (`getSiteEnvironment`). Read it as `seo.preview` (`src/config/seo.ts`).
	 */
	readonly VITE_SITE_PREVIEW: boolean;
	/**
	 * `"true"`: search engines do not index the site. Read it as `seo.noindex`
	 * (`src/config/seo.ts`).
	 */
	readonly VITE_NOINDEX?: string;
}
