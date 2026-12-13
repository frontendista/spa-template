import {
	type ThemePreference,
	getThemePreference,
	setThemePreference,
	subscribeToThemePreference,
} from "@frontendista/design-system/theme";
import * as stylex from "@stylexjs/stylex";
import { Trans, useLingui } from "@lingui/react/macro";
import { useSyncExternalStore } from "react";

import type { VoidComponent } from "$/types/component";
import { displayName } from "$/utils/display-name";

const styles = stylex.create({
	group: {
		margin: 0,
		padding: 0,
		borderWidth: 0,
	},
	options: {
		display: "flex",
		flexWrap: "wrap",
		gap: "1rem",
	},
	option: {
		display: "inline-flex",
		alignItems: "center",
		gap: "0.375rem",
	},
});

/**
 * The prerendered HTML does not know the saved theme: it shows "System". The
 * inline script of `src/routes/__root.tsx` shows the saved theme before the
 * first paint, and this control shows it after hydration.
 */
function getServerPreference(): ThemePreference {
	return "system";
}

/**
 * Lets the user select the theme. `@frontendista/design-system/theme` saves it
 * in `localStorage`. "System" removes the saved theme: the page follows the
 * theme of the browser again.
 */
export const ThemeSwitcher: VoidComponent = () => {
	const { t } = useLingui();
	const preference = useSyncExternalStore(
		subscribeToThemePreference,
		getThemePreference,
		getServerPreference,
	);
	const options: { value: ThemePreference; label: string }[] = [
		{
			value: "system",
			label: t({
				message: "System",
				comment: "Theme option: use the light or dark theme of the browser.",
			}),
		},
		{
			value: "light",
			label: t({
				message: "Light",
				comment: "Theme option.",
			}),
		},
		{
			value: "dark",
			label: t({
				message: "Dark",
				comment: "Theme option.",
			}),
		},
	];

	return (
		<fieldset {...stylex.props(styles.group)}>
			<legend>
				<Trans comment="Label of the light, dark, and system theme options.">Theme</Trans>
			</legend>
			<div {...stylex.props(styles.options)}>
				{options.map(({ value, label }) => (
					<label key={value} {...stylex.props(styles.option)}>
						<input
							type="radio"
							name="theme"
							value={value}
							checked={preference === value}
							onChange={() => {
								setThemePreference(value);
							}}
						/>
						{label}
					</label>
				))}
			</div>
		</fieldset>
	);
};
ThemeSwitcher.displayName = displayName(ThemeSwitcher);
