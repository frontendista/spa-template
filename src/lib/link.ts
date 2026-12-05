import { colors } from "@frontendista/design-system/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

export const link = stylex.create({
	/** A link in text. The reset keeps the underline. */
	base: {
		color: colors.accentContent,
		outlineColor: colors.focusRing,
		outlineOffset: "2px",
		outlineStyle: {
			default: null,
			":focus-visible": "solid",
		},
		outlineWidth: "2px",
	},
	/** A `<button>` that looks like a link. Use it with `base`. */
	button: {
		padding: 0,
		borderWidth: 0,
		backgroundColor: "transparent",
		textDecorationLine: "underline",
		cursor: "pointer",
	},
});
