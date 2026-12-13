import * as stylex from "@stylexjs/stylex";
import { msg } from "@lingui/core/macro";
import { Trans, useLingui } from "@lingui/react/macro";
import { Link, useHydrated } from "@tanstack/react-router";

import { link } from "$/lib/link";
import type { VoidComponent } from "$/types/component";
import { displayName } from "$/utils/display-name";

import { StatusPage } from "./status-page";

/** The heading of the not-found page. The root route also uses it in the page title. */
export const notFoundTitle = msg`Page not found`;

/** Shown for every URL that does not match a route. */
export const NotFoundPage: VoidComponent = () => {
	const { i18n } = useLingui();
	// `/404.html` is the HTML of all unknown URLs, so its link has no locale
	// prefix. React does not change attributes during hydration, so the new
	// `key` renders the link again after hydration, with the prefix of the URL.
	const hydrated = useHydrated();
	return (
		<StatusPage
			title={i18n._(notFoundTitle)}
			message={<Trans>The page that you requested does not exist.</Trans>}
		>
			<Link key={hydrated ? "client" : "server"} to="/" {...stylex.props(link.base)}>
				<Trans>Go to the home page</Trans>
			</Link>
		</StatusPage>
	);
};
NotFoundPage.displayName = displayName(NotFoundPage);
