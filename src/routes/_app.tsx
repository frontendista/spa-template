import * as stylex from "@stylexjs/stylex";
import { Outlet, createFileRoute } from "@tanstack/react-router";

import { LanguageSwitcher } from "$/components/layout/language-switcher";
import { Main } from "$/components/layout/main";
import { ThemeSwitcher } from "$/components/layout/theme-switcher";
import type { VoidComponent } from "$/types/component";

const styles = stylex.create({
	main: {
		display: "flex",
		flexDirection: "column",
		gap: "1rem",
		padding: "1.5rem",
	},
});

/**
 * The layout of the pages in `src/routes/_app/`. The `_` prefix makes it a
 * pathless layout: it adds no segment to the URL. Put the app header and
 * navigation here, outside `Main`.
 *
 * The not-found page and the error page of the root route do not use this
 * layout: they have their own `Main`.
 */
const AppLayout: VoidComponent = () => (
	<Main style={styles.main}>
		<Outlet />
		<LanguageSwitcher />
		<ThemeSwitcher />
	</Main>
);

export const Route = createFileRoute("/_app")({ component: AppLayout });
