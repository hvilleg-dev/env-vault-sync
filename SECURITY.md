# Security

**English** · [Español](SECURITY.es.md)

Please report security problems privately through [GitHub security advisories](https://github.com/hvilleg-dev/env-vault-sync/security/advisories/new), not in public issues. Never include real secrets, passphrases or vault files from a real project: a small made-up example is enough.

## Supported versions

Fixes go into the newest release.

## Design and limits

- AES-256-GCM with a random 16-byte IV per encryption; keys from PBKDF2-HMAC-SHA512 with a random 32-byte salt and 100,000 rounds. Only Node.js's built-in `crypto`, no dependencies.
- The vault reveals the names of your environments and roughly how big each one is. It reveals no keys or values.
- Anyone with the passphrase can read every environment in the vault. Use a long passphrase, share it through a password manager, and re-encrypt with a new one when someone leaves.
- The tool makes no network calls. Prefer `ENV_VAULT_PASSPHRASE` over `--passphrase`, which stays in your shell history.
