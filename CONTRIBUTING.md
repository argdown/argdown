# Contributing to Argdown

Thanks for helping out! You can contribute by:

- reporting bugs or requesting features in the [issue tracker](https://github.com/argdown/argdown/issues)
- opening a pull request

## Setup

See [DEVELOPMENT.md](./DEVELOPMENT.md) for requirements, installation and an overview of the packages.

## Workflow

1. Create a branch from `dev`.
2. Open your pull request against `dev`. `dev` is merged into `main` for releases.
3. Keep your branch up to date by rebasing onto `dev` (`git rebase dev`) instead of merging `dev` into it. We try to keep the history linear.

## Every pull request needs

- **Tests** for every new feature.
- **A changeset** for every feature and every bug fix. Run `yarn changeset`, pick the affected packages and the bump type, and commit the generated file in `.changeset/`.
- **Passing checks.** CI runs the following, so run it locally first:

  ```sh
  yarn build && yarn lint:all && yarn prettier:check && yarn test
  ```

## Commit messages

Start with the affected package in brackets, followed by a [Conventional Commits](https://www.conventionalcommits.org/) type, and reference the issue:

```
[<package>] <type>: <description> (#<issue>)
```

For example:

```
[cli] fix: write status messages to stderr when exporting with --stdout (#668)
```

Use `[root]` for changes outside `packages/`.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](./LICENSE).
