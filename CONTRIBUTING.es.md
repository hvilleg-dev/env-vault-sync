# Contribuir a env-vault-sync

[English](CONTRIBUTING.md) · **Español**

Gracias por ayudar. Los pull requests pequeños y enfocados son los más fáciles de revisar.

```bash
git clone https://github.com/hvilleg-dev/env-vault-sync.git
cd env-vault-sync
npm test
node bin/env-vault-sync.js --help
```

No hay nada que instalar. Necesitas Node.js 20 o superior.

1. Crea una rama: `git checkout -b feat/nuevo-comando`.
2. Agrega pruebas en `tests/`. Nunca uses secretos reales en pruebas ni issues.
3. Ejecuta `npm test`.
4. Usa [Conventional Commits](https://www.conventionalcommits.org/es/).
5. Abre el pull request contra `master`. CI corre en Linux, Windows y macOS con Node.js 20, 22 y 24.

Por favor, mantén el proyecto sin dependencias y que las bóvedas de versiones anteriores se sigan abriendo.
