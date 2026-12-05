import * as stylex from "@stylexjs/stylex";
import { Trans } from "@lingui/react/macro";
import { Link } from "@tanstack/react-router";

import { link } from "$/lib/link";
import type { VoidComponent } from "$/types/component";
import { displayName } from "$/utils/display-name";

import { StatusPage } from "./status-page";

/** Shown for every URL that does not match a route. */
export const NotFoundPage: VoidComponent = () => (
	<StatusPage
		title={<Trans>Page not found</Trans>}
		message={<Trans>The page that you requested does not exist.</Trans>}
	>
		<Link to="/" {...stylex.props(link.base)}>
			<Trans>Go to the home page</Trans>
		</Link>
	</StatusPage>
);
NotFoundPage.displayName = displayName(NotFoundPage);
