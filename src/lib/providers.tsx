import type { I18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";

import type { ParentComponent } from "$/types/component";
import { displayName } from "$/utils/display-name";

/**
 * The React providers of the app. The router (`Wrap` in `src/router.tsx`) and
 * the integration tests (`renderWithProviders` in `$/test/render`) use them, so
 * the tests render components with the same providers as the app. Add a new
 * app-wide provider here.
 */
export const AppProviders: ParentComponent<{ i18n: I18n; queryClient: QueryClient }> = ({
	i18n,
	queryClient,
	children,
}) => (
	<I18nProvider i18n={i18n}>
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	</I18nProvider>
);
AppProviders.displayName = displayName(AppProviders);
