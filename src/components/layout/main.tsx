import * as stylex from "@stylexjs/stylex";

import type { ParentComponent } from "$/types/component";
import { displayName } from "$/utils/display-name";

/** Id of the `<main>` element. The skip link and the route announcer use it. */
export const mainId = "main";

const styles = stylex.create({
	// The app moves focus to `<main>` after each navigation (see `RouteAnnouncer`).
	main: {
		outlineStyle: "none",
	},
});

/**
 * The main landmark: use it one time on each page. The layout route
 * (`src/routes/_app.tsx`) puts it around its `<Outlet />`, so its pages do not
 * use it. `tabIndex={-1}` lets the app move focus to it.
 */
export const Main: ParentComponent<{ style?: stylex.StyleXStyles }> = ({ style, children }) => (
	<main id={mainId} tabIndex={-1} {...stylex.props(styles.main, style)}>
		{children}
	</main>
);
Main.displayName = displayName(Main);
