# SPA Template

A single-page app template: React, TanStack Router and Start (prerendered SPA), TanStack Query, Lingui, StyleX with the CSS reset and color tokens of `@frontendista/design-system`, and Motion. Vercel serves it as static files.

## Quick start

```sh
mise install                            # Node.js and pnpm (versions in mise.toml)
pnpm install
pnpm exec playwright install chromium   # For E2E tests and icon generation
pnpm dev
```

The scripts are in `package.json`. CI runs the checks of `AGENTS.md` on each pull request and on each push to `main`.

`pnpm analyze` builds the app into `.dist/analyze/` and opens a bundle report (Sonda). Do not deploy this build: it contains source maps.

## Guides

- [Deployment](docs/deployment.md): Vercel project, domains, and search engine indexing
- [Security headers](docs/security-headers.md)

## Start a new project

Create the repository from this template. Then ask your coding agent to run the `new-project` skill (`/new-project` in Claude Code). The skill asks you about the app, applies your answers, removes the template leftovers, and lists the manual steps for the deployment.
