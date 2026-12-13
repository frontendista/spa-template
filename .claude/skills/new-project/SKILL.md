---
name: new-project
description: Set up a new project from this SPA template. Ask the user about the new app (name, locales, colors, logo, license, libraries, security needs), apply the answers, and remove the template leftovers. Use it one time, right after the user creates a repository from this template, or when the user says that they start a new project from it.
---

# New project from the template

Run this skill one time, in a new repository that the user made from this template. At the end, the skill removes itself.

## Rules

- Ask one question at a time. Use the question tool if you have one. Suggest a default when an earlier answer or the template gives one, and mark it as recommended.
- Do not invent values. If the user does not know a value yet, keep the template value and add the item to the follow-up list (step 6).
- Do not change files before the user confirms the summary (end of step 2).
- Do not rewrite the Git history, and do not commit, without approval from the user.
- Do not run `pnpm approve`, and do not change the permission decisions in `pnpm-workspace.yaml` (`allowBuilds`, `trustPolicyExclude`, and `minimumReleaseAgeExclude`, except the clean-up in step 3). The template decides what dependencies may do. Ignore the "Packages awaiting approval" message of `pnpm install`.

## 1. Check the start state

1. Make sure that this is a new copy of the template: `package.json` has `"name": "spa-template"`. If not, ask the user whether the setup is already done. Stop if it is.
2. Make sure that `git status` is clean. If not, ask the user what to do.
3. Run `git log --oneline`. If it shows the commits of the template, tell the user that a new project should not keep the history of the template. Do not change the history yourself.
4. Install the tools: `mise install`, `pnpm install`, `pnpm exec playwright install chromium`.
5. Run `pnpm check` and `pnpm test:e2e`. If a check fails before you change anything, stop and tell the user.

## 2. Ask about the app

Ask these questions in this order. Read the files in the "Used in" column before you ask, so that you can explain the choices.

| #   | Question                                                                                                                                                     | Default                                                                                                             | Used in                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| 1   | The name of the app                                                                                                                                          | —                                                                                                                   | `site.ts`, `og-image.html`, `README.md`       |
| 2   | The short name under the home screen icon (12 characters or less)                                                                                            | The name, if it is short enough                                                                                     | `site.ts`                                     |
| 3   | One sentence about the app (search results, link previews)                                                                                                   | —                                                                                                                   | `site.ts`, `og-image.html`, `README.md`       |
| 4   | The package name                                                                                                                                             | The name in kebab-case                                                                                              | `package.json`, workspace file                |
| 5   | The default locale (the language of the text in the code), and the other locales. For each locale: the code and the language name in that language.          | The template locales (`en`, `cs`, `he`)                                                                             | `src/config/i18n.ts`, `src/locales/`          |
| 6   | Translations: do you translate the messages, or does the user give them?                                                                                     | You translate, the user reviews                                                                                     | `src/locales/<locale>/messages.po`            |
| 7   | The page background color (also the theme color: browser toolbar, title bar of the installed app), and the icon background color                             | `colors.background` of the design system (black, and paper in the light color scheme), the logo color for the icons | `site.ts`, `__root.tsx`, `generate-icons.mjs` |
| 8   | The logo: the path to a square SVG file                                                                                                                      | Keep the template logo for now                                                                                      | `public/icon.svg`                             |
| 9   | The link preview image: text and colors                                                                                                                      | The name, the sentence, and the theme color                                                                         | `scripts/og-image.html`                       |
| 10  | The license: MIT (copyright holder and year), another license, or not open source                                                                            | MIT, the current year                                                                                               | `LICENSE`, `package.json`                     |
| 11  | The template libraries that the app will use (multiple choice: the list is `ignoreDependencies` in `knip.jsonc`)                                             | None                                                                                                                | `package.json`, `knip.jsonc`                  |
| 12  | The example pages: keep the home page and the about page as placeholders, or replace them now with pages of the app (which pages?)                           | Keep them                                                                                                           | `src/routes/`, `e2e/template/`                |
| 13  | Other origins that the app will use (API, CDN, fonts, images, analytics), sign-in in a popup window, and browser features (camera, geolocation, and similar) | None                                                                                                                | `vercel.json`                                 |

Then show a summary of all answers. Change files only after the user confirms it.

## 3. Apply the answers

Name and license:

- `package.json`: `name`. For a project that is not open source, set `"license": "UNLICENSED"` and remove `LICENSE`. Otherwise, write the license, the copyright holder, and the year to `LICENSE` and `package.json`.
- Rename `.vscode/spa-template.code-workspace` to `.vscode/<package name>.code-workspace` (`git mv`).

Locales:

- `src/config/i18n.ts`: `localeNames` and `defaultLocale`. Lingui reads the locales from this file.
- If the default locale is not `en`, write the source text in the code in the default locale (`msg`, `Trans`, and `t` calls, and the messages in `site.ts`).
- Remove the folder in `src/locales/` of each locale that the app does not have.

Branding:

- `src/config/site.ts`: the messages of `name`, `shortName`, and `description`, and `themeColor` (the page background color in the dark and the light color scheme; the web app manifest uses the dark one). Do not change the message ids.
- `src/routes/__root.tsx`: `styles.page` (the page colors). Use the color roles of `@frontendista/design-system`, not color values.
- `scripts/generate-icons.mjs`: `background` (the icon background color).
- `scripts/og-image.html`: `lang` (the default locale), the text, and the colors.
- `public/icon.svg`: copy the logo of the user.
- Run `pnpm i18n:extract`. Translate the empty `msgstr` entries in each catalog, or tell the user which entries need translations (answer 6).
- Run `pnpm generate-icons`. Look at `public/og-image.png` and `public/icon-maskable-512.png`, and tell the user if the logo does not fit.

Dependencies:

- For each library in `ignoreDependencies` that the app will not use: `pnpm remove <name>`, then remove its entry.
- `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`: remove each entry whose version is now older than `minimumReleaseAge`. Find the publish date with `pnpm view <name> time --json`.

Pages and tests:

- Change or replace `src/routes/_app/index.tsx` and `src/routes/_app/about.tsx` (answer 12). Follow "Pages" in `AGENTS.md`.
- Change the values in `e2e/template/` to the values of the app: the site name, the page titles, the headings, the links, and the locales (the tests use `cs` as a locale with a prefix and `he` as a right-to-left locale). Do not remove the keyboard and screen reader tests: change them to use two pages of the app that have links to each other.
- When the app has no right-to-left locale or only one locale, remove the tests that need it, and change the related rules in `AGENTS.md`. Tell the user which tests you removed.

Security headers (answer 13):

- Add each origin to the applicable directive of the Content Security Policy in `vercel.json`. When you add a directive that the policy does not have yet (for example, `connect-src`), include `'self'`.
- For sign-in in a popup window, change `Cross-Origin-Opener-Policy`. For browser features, change `Permissions-Policy`. For files that other sites load, change `Cross-Origin-Resource-Policy`.

## 4. Remove the template leftovers

1. Find the template values that remain: `git grep -n -i -e "spa template" -e "spa-template" -e "0f172a" -e "A single-page app built" -- ':!.claude/skills/new-project'`. Change each result, or add it to the follow-up list when the user does not know the value yet.
2. `README.md`: change the title and the first sentence. Remove the section "Start a new project".
3. `AGENTS.md`: remove the section "New project".
4. Remove this skill: `.claude/skills/new-project/`. Remove `.claude/skills/` and `.claude/` if they are empty.

## 5. Verify

Run `pnpm format`, `pnpm check`, and `pnpm test:e2e`. All must pass. Fix the cause of each failure.

## 6. Hand over

Tell the user what you changed, and give the follow-up list. It contains the values that the user did not know yet, the messages without translations, and these manual steps:

- [ ] Create the Vercel project. Set the environment variable `ENABLE_EXPERIMENTAL_COREPACK=1`, so that Vercel uses the pnpm version of `packageManager`. Keep **Automatically expose System Environment Variables** on: the build reads `VERCEL_ENV`, `VERCEL_URL`, and `VERCEL_PROJECT_PRODUCTION_URL`.
- [ ] Add the production domain in Vercel. Make the shortest domain the primary one, and redirect the other domains to it: the build uses it for all site URLs (`getSiteUrls` in `vite.config.ts`). After you add or change a domain, deploy again.
- [ ] In the build log of the first deployment, make sure that the install step uses the pinned pnpm version.
- [ ] Make sure that the Open Graph tags, the canonical URLs, and the sitemap use the production domain: `curl -s https://<domain>/ | grep -e og: -e canonical` and `curl -s https://<domain>/robots.txt`.
- [ ] Make sure that a preview deployment uses its own URL and has `noindex`: `curl -s https://<deployment-url>/ | grep -e canonical -e robots`.
- [ ] Make sure that `https://<domain>/<locale>/does-not-exist` and `https://<domain>/assets/does-not-exist.js` get status 404 (`curl -I`).
- [ ] Check the security headers: `curl -I https://<domain>`. The response must contain `Content-Security-Policy` and `Strict-Transport-Security`.
- [ ] Submit `https://<domain>/sitemap.xml` in Google Search Console and Bing Webmaster Tools.

Then ask the user whether to commit the changes.
