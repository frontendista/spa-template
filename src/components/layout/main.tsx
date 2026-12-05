import type { ParentComponent } from "$/types/component";
import { displayName } from "$/utils/display-name";

/** Id of the `<main>` element. The skip link and the route announcer use it. */
export const mainId = "main";

/**
 * The main landmark: use it one time on each page. The layout route
 * (`src/routes/_app.tsx`) puts it around its `<Outlet />`, so its pages do not
 * use it. `tabIndex={-1}` lets the app move focus to it.
 */
export const Main: ParentComponent<{ className?: string }> = ({ className, children }) => (
	<main id={mainId} tabIndex={-1} className={`outline-none ${className ?? ""}`}>
		{children}
	</main>
);
Main.displayName = displayName(Main);
