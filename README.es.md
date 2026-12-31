# env-vault-sync

[English](README.md) · **Español**

> Cifra tus archivos `.env` en un solo `.env.vault` que puedes subir al repositorio, y comparte los secretos con tu equipo a través de git. Una contraseña, varios entornos, AES-256-GCM. Sin dependencias, sin servidor y sin cuentas.

[![CI](https://github.com/hvilleg-dev/env-vault-sync/actions/workflows/ci.yml/badge.svg)](https://github.com/hvilleg-dev/env-vault-sync/actions/workflows/ci.yml)
[![CodeQL](https://github.com/hvilleg-dev/env-vault-sync/actions/workflows/codeql.yml/badge.svg)](https://github.com/hvilleg-dev/env-vault-sync/actions/workflows/codeql.yml)
[![npm](https://img.shields.io/npm/v/env-vault-sync.svg)](https://www.npmjs.com/package/env-vault-sync)
[![Licencia: MIT](https://img.shields.io/badge/Licencia-MIT-blue.svg)](LICENSE)
![Dependencias: 0](https://img.shields.io/badge/dependencias-0-brightgreen.svg)

<p align="center">
  <img src="docs/assets/demo.svg" alt="env-vault-sync cifrando development y production en una bóveda, listándolos y comparando .env con la bóveda sin mostrar valores" width="780">
</p>

<sub>Salida real. <code>diff</code> muestra qué claves cambiaron, no sus valores.</sub>

## Qué hace

Alguien nuevo pide el `.env` por chat, otro pega uno viejo y las claves de producción quedan en el historial de mensajes. env-vault-sync guarda todos los entornos en un archivo cifrado dentro de tu repositorio. Quien tenga la contraseña recrea su `.env` con un comando:

- **Seguro de subir:** `.env.vault` es un JSON con un bloque cifrado por entorno. Sin la contraseña no revela nada más que los nombres de los entornos.
- **Varios entornos:** `development`, `staging`, `production`… en el mismo archivo, y cada uno se agrega o reemplaza por separado.
- **A prueba de cambios:** AES-256-GCM detecta cualquier modificación de la bóveda. Una contraseña equivocada o un archivo alterado fallan con un mensaje claro.
- **Cuidadoso por defecto:** `diff` muestra claves, no valores. `decrypt` no reemplaza un `.env` distinto de la bóveda si no agregas `--force`.
- **Sin dependencias:** solo el módulo `crypto` incluido en Node.js.

## Inicio rápido

```bash
export ENV_VAULT_PASSPHRASE='una contraseña larga que tu equipo guarda en su gestor de contraseñas'

npx env-vault-sync encrypt                      # .env -> .env.vault [default]
git add .env.vault && git commit -m "chore: add encrypted env vault"
```

En otra computadora:

```bash
export ENV_VAULT_PASSPHRASE='…'
npx env-vault-sync decrypt                      # .env.vault -> .env
```

Deja `.env` en tu `.gitignore`. Sube solo `.env.vault`.

> En npm está la versión 1.0.1, que pide `--passphrase` en cada comando y muestra los valores en `diff`. `ENV_VAULT_PASSPHRASE`, `--force` y el `diff` solo con claves llegan en la 1.1.0. Hasta que esté en npm, úsalo desde GitHub: `npx github:hvilleg-dev/env-vault-sync`.

## Comandos

| Comando | Qué hace |
|---|---|
| `encrypt` | Cifra `--file` (por defecto `.env`) en la bóveda como `--env` (por defecto `default`). Los demás entornos no cambian. |
| `decrypt` | Escribe un entorno de la bóveda en `--file`. No reemplaza un archivo distinto sin `--force`. |
| `diff` | Compara `--file` con la bóveda: claves agregadas, quitadas y cambiadas. Los valores solo con `--show-values`. Termina con `3` si hay diferencias. |
| `list-envs` | Lista los entornos de la bóveda. |

| Opción | Significado |
|---|---|
| `--env <nombre>` | Entorno (por defecto `default`) |
| `--file <ruta>` | El archivo `.env` (por defecto `.env`) |
| `--vault <ruta>` | La bóveda (por defecto `.env.vault`) |
| `--passphrase <texto>` | Contraseña, si no está `ENV_VAULT_PASSPHRASE`. Queda en el historial de tu terminal, así que es mejor la variable. |

Códigos de salida: `0` todo bien, `1` error (contraseña equivocada, archivo que falta…), `2` uso incorrecto, `3` `diff` encontró diferencias.

## Cómo funciona el cifrado

Cada entorno se cifra por separado:

1. Se generan una sal aleatoria de 32 bytes y un IV aleatorio de 16 bytes.
2. La clave sale de tu contraseña con PBKDF2-HMAC-SHA512, 100,000 rondas.
3. El contenido del `.env` se cifra con AES-256-GCM, que agrega una etiqueta de autenticación de 16 bytes.
4. Se guarda `sal + IV + etiqueta + texto cifrado` en base64 bajo el nombre del entorno.

```json
{
  "version": 1,
  "created": "2026-12-31T21:24:02.648Z",
  "updated": "2026-12-31T21:24:02.749Z",
  "environments": { "development": "7cp0rQY/tZaA…", "production": "EMcdiF5i5Pb…" }
}
```

La seguridad depende de la contraseña: que sea larga, compártela con un gestor de contraseñas y cámbiala (volviendo a cifrar cada entorno) cuando alguien deje el equipo.

## Desde código

```js
const { extractVault, parseEnvFile } = require('env-vault-sync');
const fs = require('node:fs');

const vault = fs.readFileSync('.env.vault', 'utf8');
const vars = parseEnvFile(extractVault(vault, process.env.ENV_VAULT_PASSPHRASE, 'production'));
```

## Desarrollo

```bash
npm test   # node:test: cifrado, lector de .env y pruebas de punta a punta del comando
```

CI corre en Linux, Windows y macOS con Node.js 20, 22 y 24.

## Contribuir

Mira [CONTRIBUTING.es.md](CONTRIBUTING.es.md), el [código de conducta](CODE_OF_CONDUCT.es.md) y la [política de seguridad](SECURITY.es.md).

## Licencia

[MIT](LICENSE) © Harold Villegas
