import * as stylex from "@stylexjs/stylex";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import type { VoidComponent } from "$/types/component";
import { displayName } from "$/utils/display-name";

import { mainId } from "./main";

const styles = stylex.create({
	// Visually hidden, but screen readers read it.
	hidden: {
		position: "absolute",
		width: "1px",
		height: "1px",
		padding: 0,
		margin: "-1px",
		overflow: "hidden",
		clipPath: "inset(50%)",
		whiteSpace: "nowrap",
		borderWidth: 0,
	},
});

/**
 * After each navigation to a new path, the browser does not load a new page,
 * so it does not move focus or tell screen readers about the page. This
 * component does it:
 * - It moves focus to the main content, so keyboard users continue there.
 *   When the new page focuses an element in it (for example, a search field),
 *   that element keeps the focus.
 * - It announces the new page: the `<h1>` of the main content, or else the
 *   document title.
 * It does nothing on the first page load, because the browser does it then.
 */
export const RouteAnnouncer: VoidComponent = () => {
	const router = useRouter();
	const [message, setMessage] = useState("");

	// The router sends `onResolved` after React shows the new page.
	useEffect(
		() =>
			router.subscribe("onResolved", (event) => {
				if (!event.fromLocation || !event.pathChanged) {
					return;
				}
				const main = document.getElementById(mainId);
				if (main && !main.contains(document.activeElement)) {
					main.focus();
				}
				setMessage(main?.querySelector("h1")?.textContent?.trim() || document.title);
			}),
		[router],
	);

	// Visually hidden. `<output>` has the `status` role, a polite live region:
	// screen readers read the new text when they finish what they read now.
	return <output {...stylex.props(styles.hidden)}>{message}</output>;
};
RouteAnnouncer.displayName = displayName(RouteAnnouncer);
