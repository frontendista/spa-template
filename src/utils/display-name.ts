/**
 * The `displayName` of a component. Set it directly after the component:
 *
 *   export const Card: ParentComponent = ({ children }) => ...
 *   Card.displayName = displayName(Card);
 *
 * The name comes from the function: JavaScript gives `const Card = () => …`
 * the name "Card".
 *
 * - In development, the result is "🚀 Card".
 * - In production, the minifier renames `Card` to a short name (for example
 *   "Zd"), and the result is that short name. The bundle does not contain the
 *   names of the components.
 */
export const displayName = ({ name }: { readonly name: string }): string =>
	import.meta.env.DEV ? `🚀 ${name}` : name;
