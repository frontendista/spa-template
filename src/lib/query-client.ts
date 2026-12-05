import { QueryClient } from "@tanstack/react-query";

export function createQueryClient() {
	return new QueryClient({
		defaultOptions: {
			queries: {
				// Use cached data for 1 minute before a new fetch. With the default
				// (0), each new component that uses a query fetches it again.
				// Set a different `staleTime` per query when the data changes faster
				// or slower.
				staleTime: 60_000,
			},
		},
	});
}
