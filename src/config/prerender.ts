/**
 * The request header of the build request for `/404.html` (`notFoundPage` in
 * `vite.config.ts`). The server sends the not-found page with status 404, but
 * the build saves only pages with a successful status. With this header, the
 * server sends status 200 (`src/start.ts`). Vercel does not run the server, so
 * the header has no effect in production.
 */
export const notFoundPageHeader = "x-not-found-page";
