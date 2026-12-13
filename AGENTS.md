# AGENTS.md

## Tools

- Use pnpm. Do not use npm, yarn, or bun.
- After each change, run `pnpm format`, then `pnpm check` (format, lint, types, integration tests, knip). All must pass with no errors and no warnings.
- Before you finish a task that changes behavior, run `pnpm test:e2e`.
- Do not run watch or UI modes (`pnpm test:watch`, `pnpm test:e2e:ui`).
- After you add, rename, or remove a file in `src/routes/`, run `pnpm generate-routes`. Do not edit `src/routeTree.gen.ts`.
- If `pnpm build` changes `src/routeTree.gen.ts` after `pnpm generate-routes`, copy the `declare module '@tanstack/react-start'` block at the end of the file into `routeTreeFileFooter` in `tsr.config.json`.
- After you change `public/icon.svg` or `scripts/og-image.html`, run `pnpm generate-icons`. Do not edit the generated images in `public/`.

## Code quality

- Fix the cause of lint and type errors. Do not suppress them (`oxlint-disable`, `@ts-ignore`, `@ts-expect-error`, `any`).
- Do not change `oxlint.config.ts`, `oxfmt.config.ts`, `tsconfig.json`, or `knip.jsonc` to make a check pass. The shared rules are in `@frontendista/config`: do not turn off, weaken, or override them here. If a shared rule must change, tell the user.
- Remove the files, exports, and dependencies that your change made unused. Do not run `knip --fix`. Do not keep code "for later".
- When Knip shows "Remove from knip.jsonc → ignoreDependencies", remove that entry. Ask the user before you uninstall a library that is in `ignoreDependencies`.

## Structure

- Put domain code in `src/features/<feature>/` (`api/`, `components/`, `hooks/`, `types/`, `utils/`, as necessary). Do not import from one feature into another. Compose features in `src/routes/`.
- Move code to a shared folder (`src/components/`, `src/hooks/`, `src/lib/`, `src/utils/`, `src/types/`, `src/config/`) only when two or more features use it.
- Do not add barrel files.
- Type each component with `VoidComponent` or `ParentComponent` from `$/types/component`.
- Do not set `displayName` in `src/routes/`. The code splitter moves the route component to another chunk without the `displayName` statement, and the page fails.
- Remove the `.gitkeep` file when a folder gets real files.

## Pages

- Use `src/routes/_app/about.tsx` as the example of a page. Keep route files thin.
- Give each page one `<h1>`, and a title and a description with `getPageMeta`. The root route adds the other SEO tags.
- Do not add a `<main>` element. The `_app` layout adds `Main`.
- For a URL that does not exist, throw `notFound()` in the loader.
- For a dynamic path (`$param`), add the rewrites that `e2e/template/deployment.spec.ts` shows.

## Text

- Write all user-visible text with Lingui: `Trans` and `useLingui` in components, `msg` and `context.i18n` outside components.
- After you add or change text, run `pnpm i18n:extract`, and translate the new messages in each `src/locales/<locale>/messages.po`. If you cannot translate them, tell the user.
- Write `<Link>` paths without a locale prefix. The router adds it.

## UI

- Style components with StyleX: `stylex.create` in the component file, and `{...stylex.props(styles.x)}` on the element. Do not use `className` or global CSS for components. `src/styles.css` has only the reset and the page styles.
- Use the color roles of `@frontendista/design-system/tokens.stylex` (`colors.x`). Do not hard-code colors or import the palette. Its `DESIGN.md` tells which role to use. Style links with `link.base` (`src/lib/link.ts`).
- To let a component get styles from its parent, give it a `style?: stylex.StyleXStyles` prop (see `Main`).
- Use StyleX for states that come from props or state (`stylex.props(styles.link, current && styles.current)`). StyleX does not support attribute selectors.
- For large movements, use `useReducedMotion()` and show a static version.
- Use `dvh`, not `vh`. Keep content in the safe area.
- The supported browsers are `browserslist` in `package.json` (StyleX reads it, and `vite.config.ts` gives it to Vite). Do not add CSS polyfills or fallbacks for older browsers.

## Testing

- Do not write unit tests. Write E2E tests of user flows in `e2e/features/<feature>/`. Do not put the tests of the project in `e2e/template/`.
- Write integration tests (`*.int.test.tsx`, next to the code) only for states that E2E tests cannot easily make. Use `renderWithProviders` from `$/test/render` and its `user`.
- Find elements by role, label, or text. In E2E tests, use web-first assertions. Do not use `page.waitForTimeout`.
- Call `expectNoAxeViolations(page)` from `#e2e/axe` after each new page or UI state. Fix each violation. Do not disable axe rules without approval from the user.
- Test each new page in a locale with a prefix (`cs`) and in a right-to-left locale (`he`).

## Security

- When the app uses another origin (API, CDN, script, font, image), add it to the Content Security Policy in `vercel.json`. When you add a directive that the policy does not have yet (for example, `connect-src`), include `'self'`: a directive replaces `default-src` for its resource type.
- Do not add `'unsafe-eval'` or `*` sources without approval from the user.

## Dependencies

- Obey the supply-chain policy in `pnpm-workspace.yaml`. Do not add exceptions to it without approval from the user.

## New project

- When the user starts a new project from this template, run the `new-project` skill. Ask the user for the values. Do not invent them.
