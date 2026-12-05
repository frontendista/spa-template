import * as stylex from "@stylexjs/stylex";
import { Trans } from "@lingui/react/macro";
import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";

import type { VoidComponent } from "$/types/component";
import { link } from "$/lib/link";
import { displayName } from "$/utils/display-name";

import { StatusPage } from "./status-page";

const styles = stylex.create({
	details: {
		maxWidth: "100%",
		overflow: "auto",
		fontSize: "0.875rem",
		lineHeight: 1.429,
		textAlign: "left",
	},
});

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
			{import.meta.env.DEV && <pre {...stylex.props(styles.details)}>{String(error)}</pre>}
			<button type="button" onClick={retry} {...stylex.props(link.base, link.button)}>
				<Trans>Try again</Trans>
			</button>
		</StatusPage>
	);
};
ErrorPage.displayName = displayName(ErrorPage);
