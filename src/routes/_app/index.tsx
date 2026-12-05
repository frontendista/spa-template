import * as stylex from "@stylexjs/stylex";
import { Trans, useLingui } from "@lingui/react/macro";
import { Link, createFileRoute } from "@tanstack/react-router";

import { site } from "$/config/site";
import { link } from "$/lib/link";
import type { VoidComponent } from "$/types/component";

const styles = stylex.create({
	heading: {
		fontSize: "1.5rem",
		lineHeight: 1.333,
		fontWeight: 600,
	},
});

const HomePage: VoidComponent = () => {
	const { i18n } = useLingui();

	return (
		<>
			<h1 {...stylex.props(styles.heading)}>{i18n._(site.name)}</h1>
			<Link to="/about" {...stylex.props(link.base)}>
				<Trans>About</Trans>
			</Link>
		</>
	);
};

export const Route = createFileRoute("/_app/")({ component: HomePage });
