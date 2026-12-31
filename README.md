# env-vault-sync

**English** · [Español](README.es.md)

> Encrypt your `.env` files into one `.env.vault` that is safe to commit, and share secrets with your team through git. One passphrase, several environments, AES-256-GCM. No dependencies, no server, no account.

[![CI](https://github.com/hvilleg-dev/env-vault-sync/actions/workflows/ci.yml/badge.svg)](https://github.com/hvilleg-dev/env-vault-sync/actions/workflows/ci.yml)
[![CodeQL](https://github.com/hvilleg-dev/env-vault-sync/actions/workflows/codeql.yml/badge.svg)](https://github.com/hvilleg-dev/env-vault-sync/actions/workflows/codeql.yml)
[![npm](https://img.shields.io/npm/v/env-vault-sync.svg)](https://www.npmjs.com/package/env-vault-sync)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![Dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen.svg)

<p align="center">
  <img src="docs/assets/demo.svg" alt="env-vault-sync encrypting development and production into one vault, listing them, and comparing .env with the vault without showing values" width="780">
</p>

<sub>Real output. <code>diff</code> shows which keys changed, not their values.</sub>

## What it does

New teammates ask for the `.env` on chat, someone pastes an old one, and production keys end up in a message history. env-vault-sync keeps every environment in one encrypted file in your repository. Whoever has the passphrase can recreate their `.env` in one command:

- **Safe to commit:** `.env.vault` is JSON with one encrypted blob per environment. Without the passphrase it reveals nothing but the environment names.
- **Several environments:** `development`, `staging`, `production`… in the same file, each added or replaced on its own.
- **Tamper-proof:** AES-256-GCM detects any change to the vault. A wrong passphrase and a modified file both fail clearly.
- **Careful by default:** `diff` shows keys, not values. `decrypt` won't overwrite a `.env` that differs from the vault unless you pass `--force`.
- **No dependencies:** only Node.js's built-in `crypto`.

## Quick start

```bash
export ENV_VAULT_PASSPHRASE='a long passphrase your team keeps in its password manager'

npx env-vault-sync encrypt                      # .env -> .env.vault [default]
git add .env.vault && git commit -m "chore: add encrypted env vault"
```

On another machine:

```bash
export ENV_VAULT_PASSPHRASE='…'
npx env-vault-sync decrypt                      # .env.vault -> .env
```

Keep `.env` in your `.gitignore`. Commit only `.env.vault`.

> npm has version 1.0.1, which needs `--passphrase` on every command and shows values in `diff`. `ENV_VAULT_PASSPHRASE`, `--force` and the key-only `diff` come in 1.1.0. Until it is on npm, run it from GitHub: `npx github:hvilleg-dev/env-vault-sync`.

## Commands

| Command | What it does |
|---|---|
| `encrypt` | Encrypts `--file` (default `.env`) into the vault as `--env` (default `default`). Other environments stay as they are. |
| `decrypt` | Writes one environment of the vault to `--file`. Refuses to overwrite a different file unless `--force`. |
| `diff` | Compares `--file` with the vault: added, removed and changed keys. Values only with `--show-values`. Exits with `3` when there are differences. |
| `list-envs` | Lists the environments in the vault. |

| Option | Meaning |
|---|---|
| `--env <name>` | Environment (default `default`) |
| `--file <path>` | The `.env` file (default `.env`) |
| `--vault <path>` | The vault (default `.env.vault`) |
| `--passphrase <text>` | Passphrase, if `ENV_VAULT_PASSPHRASE` is not set. It stays in your shell history, so the variable is better. |

Exit codes: `0` success, `1` error (wrong passphrase, missing file…), `2` wrong usage, `3` `diff` found differences.

## How the encryption works

Each environment is encrypted on its own:

1. A random 32-byte salt and a random 16-byte IV are generated.
2. The key comes from your passphrase with PBKDF2-HMAC-SHA512, 100,000 rounds.
3. The `.env` content is encrypted with AES-256-GCM, which adds a 16-byte authentication tag.
4. `salt + IV + tag + ciphertext` is stored in base64 under the environment's name.

```json
{
  "version": 1,
  "created": "2026-12-31T21:24:02.648Z",
  "updated": "2026-12-31T21:24:02.749Z",
  "environments": { "development": "7cp0rQY/tZaA…", "production": "EMcdiF5i5Pb…" }
}
```

Your security depends on the passphrase: make it long, share it through a password manager, and change it (re-encrypt every environment) when someone leaves the team.

## Use it from code

```js
const { extractVault, parseEnvFile } = require('env-vault-sync');
const fs = require('node:fs');

const vault = fs.readFileSync('.env.vault', 'utf8');
const vars = parseEnvFile(extractVault(vault, process.env.ENV_VAULT_PASSPHRASE, 'production'));
```

## Development

```bash
npm test   # node:test: crypto, parser and end-to-end CLI runs
```

CI runs on Linux, Windows and macOS with Node.js 20, 22 and 24.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), the [code of conduct](CODE_OF_CONDUCT.md) and the [security policy](SECURITY.md).

## License

[MIT](LICENSE) © Harold Villegas
