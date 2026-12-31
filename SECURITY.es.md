# Seguridad

[English](SECURITY.md) · **Español**

Reporta los problemas de seguridad en privado con los [avisos de seguridad de GitHub](https://github.com/hvilleg-dev/env-vault-sync/security/advisories/new), no en issues públicos. Nunca incluyas secretos, contraseñas ni bóvedas de un proyecto real: basta un ejemplo inventado y pequeño.

## Versiones con soporte

Los arreglos van en la versión más nueva.

## Diseño y límites

- AES-256-GCM con un IV aleatorio de 16 bytes en cada cifrado; claves con PBKDF2-HMAC-SHA512, sal aleatoria de 32 bytes y 100,000 rondas. Solo el módulo `crypto` de Node.js, sin dependencias.
- La bóveda deja ver los nombres de tus entornos y más o menos su tamaño. No deja ver claves ni valores.
- Quien tenga la contraseña puede leer todos los entornos de la bóveda. Usa una contraseña larga, compártela con un gestor de contraseñas y vuelve a cifrar con una nueva cuando alguien deje el equipo.
- La herramienta no hace llamadas de red. Mejor usa `ENV_VAULT_PASSPHRASE` que `--passphrase`, que queda en el historial de tu terminal.
