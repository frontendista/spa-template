import { colors } from "@frontendista/design-system/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Trans } from "@lingui/react/macro";
import type { MouseEvent } from "react";

import { link } from "$/lib/link";
import type { VoidComponent } from "$/types/component";
import { displayName } from "$/utils/display-name";

import { mainId } from "./main";

const styles = stylex.create({
	/** Visually hidden until it has the keyboard focus. */
	link: {
		position: {
			default: "absolute",
			":focus": "fixed",
		},
		insetBlockStart: {
			default: null,
			":focus": "0.5rem",
		},
		insetInlineStart: {
			default: null,
			":focus": "0.5rem",
		},
		zIndex: {
			default: null,
			":focus": 50,
		},
		width: {
			default: "1px",
			":focus": "auto",
		},
		height: {
			default: "1px",
			":focus": "auto",
		},
		margin: {
			default: "-1px",
			":focus": 0,
		},
		paddingBlock: {
			default: 0,
			":focus": "0.5rem",
		},
		paddingInline: {
			default: 0,
			":focus": "1rem",
		},
		overflow: {
			default: "hidden",
			":focus": "visible",
		},
		clipPath: {
			default: "inset(50%)",
			":focus": "none",
		},
		whiteSpace: {
			default: "nowrap",
			":focus": "normal",
		},
		borderWidth: 0,
		borderRadius: {
			default: null,
			":focus": "0.25rem",
		},
		backgroundColor: {
			default: null,
			":focus": colors.surface,
		},
	},
});

function skipToMain(event: MouseEvent<HTMLAnchorElement>) {
	const main = document.getElementById(mainId);
	if (!main) {
		return;
	}
	// Move focus without a URL change: the router handles `#main` as a navigation.
	event.preventDefault();
	main.focus();
}

/**
 * The first focusable element on each page. Keyboard and screen reader users
 * go past the header and navigation to the main content. Hidden until focused.
 */
export const SkipLink: VoidComponent = () => (
	<a href={`#${mainId}`} onClick={skipToMain} {...stylex.props(link.base, styles.link)}>
		<Trans>Skip to main content</Trans>
	</a>
);
SkipLink.displayName = displayName(SkipLink);
