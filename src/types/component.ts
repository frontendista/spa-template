import type { FunctionComponent, ReactNode } from "react";

/*
 * Component types that show whether a component takes `children` (the same
 * idea as the component types of Solid). Use them for each component. For the
 * props of other functions with children, use `ParentProps`.
 */

/**
 * A React `FunctionComponent` that returns `ReactNode`. React's type also
 * allows `Promise<ReactNode>` (for async server components), and libraries
 * that expect `(props) => ReactNode` (for example `shellComponent` of
 * TanStack Router) do not accept it.
 */
interface Component<P extends object> extends FunctionComponent<P> {
	(props: P): ReactNode;
}

/** The props `P`. `children` is not allowed. */
type VoidProps<P extends object = object> = P & { children?: never };

/** The props `P` and optional `children` (any React node). */
export type ParentProps<P extends object = object> = P & { children?: ReactNode };

/** A component without children, for example `<Badge label="New" />`. */
export type VoidComponent<P extends object = object> = Component<VoidProps<P>>;

/** A component with optional children, for example `<Card title="…">…</Card>`. */
export type ParentComponent<P extends object = object> = Component<ParentProps<P>>;
