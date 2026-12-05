import { Trans } from "@lingui/react/macro";
import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";

import type { VoidComponent } from "$/types/component";
import { displayName } from "$/utils/display-name";

import { StatusPage } from "./status-page";

/** Shown when a route loader or component throws an error. */
export const ErrorPage: VoidComponent<ErrorComponentProps> = ({ error }) => {
	const router = useRouter();

	// `invalidate()` loads the route again and resets the error boundary.
	const retry = () => {
		void router.invalidate();
	};

	return (
		<StatusPage
			alert
			title={<Trans>Something went wrong</Trans>}
			message={<Trans>An unexpected error occurred. Try again.</Trans>}
		>
			{/* Show the error details only in development. */}
			{import.meta.env.DEV && (
				<pre className="max-w-full overflow-auto text-sm text-left">{String(error)}</pre>
			)}
			<button type="button" className="underline" onClick={retry}>
				<Trans>Try again</Trans>
			</button>
		</StatusPage>
	);
};
ErrorPage.displayName = displayName(ErrorPage);
