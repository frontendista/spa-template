import { Trans } from "@lingui/react/macro";
import type { MouseEvent } from "react";

import type { VoidComponent } from "$/types/component";
import { displayName } from "$/utils/display-name";

import { mainId } from "./main";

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
	<a
		href={`#${mainId}`}
		onClick={skipToMain}
		className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2 focus:text-black focus:shadow"
	>
		<Trans>Skip to main content</Trans>
	</a>
);
SkipLink.displayName = displayName(SkipLink);
