# Changelog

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
