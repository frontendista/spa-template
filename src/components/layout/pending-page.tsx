import * as stylex from "@stylexjs/stylex";
import { Trans } from "@lingui/react/macro";

import type { VoidComponent } from "$/types/component";
import { displayName } from "$/utils/display-name";

const styles = stylex.create({
	pending: {
		display: "flex",
		justifyContent: "center",
		padding: "1.5rem",
	},
});

/**
 * Shown while a route loads (loader, lazy route code, or a suspended query).
 * The router shows it only when loading takes longer than `defaultPendingMs`
 * (1 s), so fast navigations do not flash it.
 * `<output>` has the `status` role, so screen readers announce the text.
 */
export const PendingPage: VoidComponent = () => (
	<output {...stylex.props(styles.pending)}>
		<Trans>Loading…</Trans>
	</output>
);
PendingPage.displayName = displayName(PendingPage);
