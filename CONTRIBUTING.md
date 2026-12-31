# Contributing to env-vault-sync

**English** · [Español](CONTRIBUTING.es.md)

Thanks for helping. Small, focused pull requests are easiest to review.

```bash
git clone https://github.com/hvilleg-dev/env-vault-sync.git
cd env-vault-sync
npm test
node bin/env-vault-sync.js --help
```

There is nothing to install. You need Node.js 20 or newer.

1. Create a branch: `git checkout -b feat/new-command`.
2. Add tests in `tests/`. Never use real secrets in tests or issues.
3. Run `npm test`.
4. Use [Conventional Commits](https://www.conventionalcommits.org/).
5. Open a pull request against `master`. CI runs on Linux, Windows and macOS with Node.js 20, 22 and 24.

Please keep the project free of dependencies, and keep vaults made by older versions readable.
