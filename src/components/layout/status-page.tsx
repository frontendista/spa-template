import type { ReactNode } from "react";

import type { ParentComponent } from "$/types/component";
import { displayName } from "$/utils/display-name";

import { Main } from "./main";

interface StatusPageProps {
	/** The `<h1>` of the page. */
	title: ReactNode;
	message: ReactNode;
	/**
	 * Gives the title and the message the `alert` role, so that screen readers
	 * read them immediately. Use it for errors.
	 */
	alert?: boolean;
}

/**
 * A centered full-height page with a title and a message, for the pages that
 * the root route shows instead of a page (not-found page, error page).
 * `children` comes after the message (for example, a link or a button).
 */
export const StatusPage: ParentComponent<StatusPageProps> = ({
	title,
	message,
	alert = false,
	children,
}) => (
	<Main className="mx-auto flex min-h-dvh-safe max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
		<div role={alert ? "alert" : undefined} className="flex flex-col gap-4">
			<h1 className="text-2xl font-semibold">{title}</h1>
			<p>{message}</p>
		</div>
		{children}
	</Main>
);
StatusPage.displayName = displayName(StatusPage);
