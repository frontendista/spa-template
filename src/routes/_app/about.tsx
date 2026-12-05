import * as stylex from "@stylexjs/stylex";
import { msg } from "@lingui/core/macro";
import { Trans, useLingui } from "@lingui/react/macro";
import { Link, createFileRoute } from "@tanstack/react-router";

import { site } from "$/config/site";
import { link } from "$/lib/link";
import { getPageMeta } from "$/lib/seo";
import type { VoidComponent } from "$/types/component";

const styles = stylex.create({
	heading: {
		fontSize: "1.5rem",
		lineHeight: 1.333,
		fontWeight: 600,
	},
});

// Declare the page component before `Route`: `Route` uses it when the module
// loads, and a `const` is not available before its declaration.
const AboutPage: VoidComponent = () => {
	const { i18n } = useLingui();

	return (
		<>
			<h1 {...stylex.props(styles.heading)}>
				<Trans>About</Trans>
			</h1>
			<p>{i18n._(site.description)}</p>
			<Link to="/" {...stylex.props(link.base)}>
				<Trans>Go to the home page</Trans>
			</Link>
		</>
	);
};

export const Route = createFileRoute("/_app/about")({
	// Outside components, translate with the `i18n` of the router context.
	head: ({ match: { context } }) => ({
		meta: getPageMeta(context.i18n, {
			title: msg`About`,
			description: msg`Learn what this app is and who makes it.`,
		}),
	}),
	component: AboutPage,
});
