import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";

import { safeArea } from "$/lib/safe-area";
import type { ParentComponent } from "$/types/component";
import { displayName } from "$/utils/display-name";

import { Main } from "./main";

const styles = stylex.create({
	main: {
		display: "flex",
		flexDirection: "column",
		alignItems: "center",
		justifyContent: "center",
		gap: "1rem",
		maxWidth: "28rem",
		marginInline: "auto",
		padding: "1.5rem",
		textAlign: "center",
	},
	content: {
		display: "flex",
		flexDirection: "column",
		gap: "1rem",
	},
	heading: {
		fontSize: "1.5rem",
		lineHeight: 1.333,
		fontWeight: 600,
	},
});

interface StatusPageProps {
	/** The `<h1>` of the page. */
	title: ReactNode;
	message: ReactNode;
	/**
	 * Gives the title and the message the `alert` role, so that screen readers
	 * read them immediately. Use it for errors.
	 */
	alert?: boolean;
}

/**
 * A centered full-height page with a title and a message, for the pages that
 * the root route shows instead of a page (not-found page, error page).
 * `children` comes after the message (for example, a link or a button).
 */
export const StatusPage: ParentComponent<StatusPageProps> = ({
	title,
	message,
	alert = false,
	children,
}) => (
	<Main style={[safeArea.fullHeight, styles.main]}>
		<div role={alert ? "alert" : undefined} {...stylex.props(styles.content)}>
			<h1 {...stylex.props(styles.heading)}>{title}</h1>
			<p>{message}</p>
		</div>
		{children}
	</Main>
);
StatusPage.displayName = displayName(StatusPage);
