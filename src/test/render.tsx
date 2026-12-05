import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";

import { defaultLocale } from "$/config/i18n";
import { createI18n } from "$/lib/i18n";
import { AppProviders } from "$/lib/providers";
import { createQueryClient } from "$/lib/query-client";
import type { ParentProps } from "$/types/component";

/**
 * Renders `ui` with the app providers (`AppProviders`, the same as the router).
 * Each call gets a new QueryClient with the app defaults, but without retries,
 * so error states show immediately. The text is in the default locale: outside
 * production builds, the compiled messages contain their source text.
 * `rerender` keeps the providers.
 */
export function renderWithProviders(ui: ReactElement) {
	const queryClient = createQueryClient();
	const defaults = queryClient.getDefaultOptions();
	queryClient.setDefaultOptions({
		queries: {
			...defaults.queries,
			retry: false,
		},
		mutations: {
			...defaults.mutations,
			retry: false,
		},
	});
	const i18n = createI18n();
	i18n.loadAndActivate({
		locale: defaultLocale,
		messages: {},
	});
	const user = userEvent.setup();
	const result = render(ui, {
		wrapper: ({ children }: ParentProps) => (
			<AppProviders i18n={i18n} queryClient={queryClient}>
				{children}
			</AppProviders>
		),
	});

	return {
		...result,
		queryClient,
		user,
	};
}
