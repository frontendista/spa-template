import { Trans, useLingui } from "@lingui/react/macro";
import { Link, createFileRoute } from "@tanstack/react-router";

import { site } from "$/config/site";
import type { VoidComponent } from "$/types/component";

const HomePage: VoidComponent = () => {
	const { i18n } = useLingui();

	return (
		<>
			<h1 className="text-2xl font-semibold">{i18n._(site.name)}</h1>
			<Link to="/about" className="underline">
				<Trans>About</Trans>
			</Link>
		</>
	);
};

export const Route = createFileRoute("/_app/")({ component: HomePage });
