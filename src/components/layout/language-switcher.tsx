import * as stylex from "@stylexjs/stylex";
import { useLingui } from "@lingui/react/macro";
import { useLocation } from "@tanstack/react-router";

import { localeCodes, localeNames } from "$/config/i18n";
import { localizePath, savePreferredLocale } from "$/lib/i18n";
import { link } from "$/lib/link";
import type { VoidComponent } from "$/types/component";
import { displayName } from "$/utils/display-name";

const styles = stylex.create({
	list: {
		display: "flex",
		flexWrap: "wrap",
		gap: "1rem",
		paddingInlineStart: 0,
		listStyleType: "none",
	},
	current: {
		fontWeight: 600,
		textDecorationLine: "none",
	},
});

/**
 * Links to the current page in each locale. Each link loads a new page: the
 * build prerenders each page in each locale, and it finds these pages through
 * these links.
 *
 * Put the switcher in the page content (or in a layout route), not in the root
 * route: the SPA shell has no page content, so its HTML cannot have the
 * current URL.
 */
export const LanguageSwitcher: VoidComponent = () => {
	const { i18n, t } = useLingui();
	const pathname = useLocation({ select: (location) => location.pathname });

	return (
		<nav aria-label={t`Language`}>
			<ul {...stylex.props(styles.list)}>
				{localeCodes.map((locale) => (
					<li key={locale}>
						<a
							href={localizePath(pathname, locale)}
							hrefLang={locale}
							lang={locale}
							aria-current={locale === i18n.locale ? "page" : undefined}
							onClick={() => {
								savePreferredLocale(locale);
							}}
							{...stylex.props(link.base, locale === i18n.locale && styles.current)}
						>
							{localeNames[locale]}
						</a>
					</li>
				))}
			</ul>
		</nav>
	);
};
LanguageSwitcher.displayName = displayName(LanguageSwitcher);
