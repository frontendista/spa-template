import * as stylex from "@stylexjs/stylex";

export const safeArea = stylex.create({
	/**
	 * The full height of the viewport (`dvh`) without the safe-area padding of
	 * `body` (`src/styles.css`). Use it for full-height content in `body`. With
	 * `100dvh`, the page is higher than the screen on phones with a notch, so it
	 * scrolls.
	 */
	fullHeight: {
		minHeight: "calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom))",
	},
});
