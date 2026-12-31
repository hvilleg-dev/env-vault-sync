# Changelog

## [1.1.0] - 2026-12-31

### Added

- The passphrase can come from `ENV_VAULT_PASSPHRASE`, so it stays out of your shell history.
- `--force` for `decrypt`, `--show-values` for `diff`, and `--version`.
- The vault records when it was last `updated`. `created` keeps its first date.
- `.env` lines that start with `export` are read.
- README in English and Spanish that matches the real commands, security policy, code of conduct.

### Changed

- `diff` shows which keys changed, not their values (use `--show-values` to see them), and exits with `3` when there are differences.
- `decrypt` refuses to overwrite a `.env` that differs from the vault unless you pass `--force`.
- Clear exit codes: `1` errors, `2` wrong usage. Requires Node.js 20 or newer.
- Vaults made by 1.0.x open as before.

### Removed

- Unused TypeScript drafts (they described a different, unsafe design), Jest and ESLint configs, and the automatic npm release workflow.

## [1.0.1] - 2026-12-31

### Changed

- npm package now ships only the command, the JavaScript source, README, LICENSE and this changelog (no TypeScript drafts, tests or CI files).
- package.json now links to the repository, issues and homepage.
- CI now runs the real test suite (`npm test`) on `master`, the default branch, with Node 18, 20 and 22.

## [1.0.0] - 2026-11-03

### Added

- Initial release with core vault functionality
- `init` command for vault creation
- `encrypt` command with AES-256-CBC
- `decrypt` command with integrity verification
- `sync` command for team synchronization
- Full TypeScript implementation with Jest tests
- GitHub Actions CI/CD pipeline
- >80% test coverage
- MIT License

[1.0.0]: https://github.com/hvilleg-dev/env-vault-sync/releases/tag/v1.0.0
