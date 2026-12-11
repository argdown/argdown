# AGENTS.md

Argdown is a syntax for analyzing complex argumentation. This repo is a Yarn 4 monorepo (lerna + nx) with all packages in `packages/`. See [DEVELOPMENT.md](./DEVELOPMENT.md) for what each package does.

## Setup

```sh
corepack enable
yarn install
```

## Commands

Run from the repo root:

| Command               | What it does                   |
| --------------------- | ------------------------------ |
| `yarn build`          | Build all packages             |
| `yarn test`           | Test all packages              |
| `yarn lint:all`       | ESLint over all package `src/` |
| `yarn prettier:check` | Check formatting               |
| `yarn prettier:fix`   | Fix formatting                 |

For a single package: `yarn workspace <package-name> run <script>`, e.g. `yarn workspace @argdown/core run test`.

## Before you finish

Run what CI runs (`.github/workflows/node.js.yml`), in this order:

```sh
yarn build && yarn lint:all && yarn prettier:check && yarn test
```

## Rules

- Branch off `dev` and open PRs against `dev`. Rebase onto `dev` instead of merging it in; keep history linear.
- Write commit messages as `[<package>] <type>: <description> (#<issue>)`: the affected package in brackets, then a [Conventional Commits](https://www.conventionalcommits.org/) type, e.g. `[cli] fix: write status messages to stderr (#668)`. Use `[root]` for changes outside `packages/`.
- Every feature and every bug fix gets a changeset: `yarn changeset`.
- Every new feature gets tests, in the package's existing test setup (mocha in most packages, vitest in `argdown-language-server`).
- Never commit an `npmAuthToken` in `.yarnrc.yml`.
