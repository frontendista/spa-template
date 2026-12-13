import { createMiddleware, createStart } from "@tanstack/react-start";

import { notFoundPageHeader } from "$/config/prerender";

/**
 * Sends the not-found page with status 200 when the request has
 * `notFoundPageHeader`, so that the build can save it as `/404.html` (see
 * `notFoundPage` in `vite.config.ts`). Other responses do not change.
 */
const notFoundPageForBuild = createMiddleware().server(async ({ request, next }) => {
	const result = await next();
	if (result.response.status !== 404 || request.headers.get(notFoundPageHeader) !== "true") {
		return result;
	}
	return new Response(result.response.body, {
		status: 200,
		headers: result.response.headers,
	});
});

export const startInstance = createStart(() => ({
	requestMiddleware: [notFoundPageForBuild],
}));
