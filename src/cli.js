'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { version } = require('../package.json');
const { extractVault, listEnvironments, parseEnvFile, upsertEnvironment } = require('./vault');

const VAULT_FILE = '.env.vault';
const PASSPHRASE_VAR = 'ENV_VAULT_PASSPHRASE';

const HELP = `env-vault-sync ${version}

Encrypts your .env files into one .env.vault file that is safe to commit,
so your team shares secrets through git. AES-256-GCM, key from your
passphrase with PBKDF2 (SHA-512, 100,000 rounds). No dependencies.

Usage:
  env-vault-sync encrypt     Encrypt .env into .env.vault (adds or replaces one environment)
  env-vault-sync decrypt     Decrypt one environment of .env.vault into .env
  env-vault-sync diff        Compare .env with the vault (keys only, unless --show-values)
  env-vault-sync list-envs   List the environments in the vault

Options:
  --env <name>          Environment name (default: "default")
  --file <path>         The .env file (default: ".env")
  --vault <path>        The vault file (default: ".env.vault")
  --passphrase <text>   Passphrase. Better: set ${PASSPHRASE_VAR}, so it stays
                        out of your shell history
  --force               decrypt: overwrite a .env file that differs from the vault
  --show-values         diff: print the values, not only the keys
  -h, --help            Show this help
  -v, --version         Show the version
`;

class UsageError extends Error {}

function parseArgs(argv) {
  const args = { command: null, passphrase: null, env: 'default', file: '.env', vault: VAULT_FILE, force: false, showValues: false };
  const valueFlags = { '--passphrase': 'passphrase', '--env': 'env', '--file': 'file', '--vault': 'vault' };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (valueFlags[arg]) {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith('--')) throw new UsageError(`${arg} needs a value.`);
      args[valueFlags[arg]] = value;
      i += 1;
    } else if (arg === '--force') args.force = true;
    else if (arg === '--show-values') args.showValues = true;
    else if (arg === '-h' || arg === '--help') args.help = true;
    else if (arg === '-v' || arg === '--version') args.version = true;
    else if (arg.startsWith('-')) throw new UsageError(`Unknown option: ${arg}`);
    else if (!args.command) args.command = arg;
    else throw new UsageError(`Unexpected argument: ${arg}`);
  }
  return args;
}

/**
 * Run the CLI. Returns the exit code.
 * @param {string[]} argv the arguments after the program name (process.argv also works)
 */
function run(argv = process.argv, io = {}) {
  const out = io.stdout || process.stdout;
  const err = io.stderr || process.stderr;
  const env = io.env || process.env;
  const cwd = io.cwd || process.cwd();
  // Accepts either the arguments alone or the full process.argv (as in 1.0).
  const raw = argv.length > 0 && /^node(\.exe)?$/i.test(path.basename(String(argv[0]))) ? argv.slice(2) : argv;

  let args;
  try {
    args = parseArgs(raw);
  } catch (e) {
    err.write(`Error: ${e.message}\n\n${HELP}`);
    return 2;
  }
  if (args.help) {
    out.write(HELP);
    return 0;
  }
  if (args.version) {
    out.write(`${version}\n`);
    return 0;
  }
  if (!args.command) {
    out.write(HELP);
    return 0;
  }

  const filePath = path.resolve(cwd, args.file);
  const vaultPath = path.resolve(cwd, args.vault);
  const passphrase = args.passphrase || env[PASSPHRASE_VAR] || '';
  const needPassphrase = () => {
    if (!passphrase) throw new UsageError(`A passphrase is required: set ${PASSPHRASE_VAR} or pass --passphrase.`);
    return passphrase;
  };
  const readVault = () => {
    if (!fs.existsSync(vaultPath)) throw new Error(`Vault not found: ${args.vault}`);
    return fs.readFileSync(vaultPath, 'utf8');
  };

  try {
    switch (args.command) {
      case 'encrypt': {
        const secret = needPassphrase();
        if (!fs.existsSync(filePath)) throw new Error(`File not found: ${args.file}`);
        const content = fs.readFileSync(filePath, 'utf8');
        const existing = fs.existsSync(vaultPath) ? fs.readFileSync(vaultPath, 'utf8') : null;
        fs.writeFileSync(vaultPath, `${upsertEnvironment(existing, args.env, content, secret)}\n`);
        const count = Object.keys(parseEnvFile(content)).length;
        out.write(`Encrypted ${count} variable(s) from ${args.file} into ${args.vault} [env: ${args.env}]\n`);
        return 0;
      }
      case 'decrypt': {
        const secret = needPassphrase();
        const content = extractVault(readVault(), secret, args.env);
        if (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8') !== content && !args.force) {
          throw new Error(`${args.file} already exists and differs from the vault. Run "env-vault-sync diff" to compare, or add --force to overwrite it.`);
        }
        fs.writeFileSync(filePath, content);
        const count = Object.keys(parseEnvFile(content)).length;
        out.write(`Decrypted ${count} variable(s) from ${args.vault} into ${args.file} [env: ${args.env}]\n`);
        return 0;
      }
      case 'diff': {
        const secret = needPassphrase();
        if (!fs.existsSync(filePath)) throw new Error(`File not found: ${args.file}`);
        const local = parseEnvFile(fs.readFileSync(filePath, 'utf8'));
        const stored = parseEnvFile(extractVault(readVault(), secret, args.env));
        const show = (v) => (args.showValues ? `=${v}` : '');
        const lines = [];
        for (const key of [...new Set([...Object.keys(local), ...Object.keys(stored)])].sort()) {
          if (!(key in stored)) lines.push(`  + ${key}${show(local[key])}  (only in ${args.file})`);
          else if (!(key in local)) lines.push(`  - ${key}${show(stored[key])}  (only in the vault)`);
          else if (local[key] !== stored[key]) {
            lines.push(args.showValues ? `  ~ ${key}: "${stored[key]}" -> "${local[key]}"` : `  ~ ${key}  (value differs)`);
          }
        }
        out.write(`${args.file} compared with ${args.vault} [env: ${args.env}]\n`);
        out.write(lines.length ? `${lines.join('\n')}\n` : '  No differences.\n');
        return lines.length ? 3 : 0;
      }
      case 'list-envs': {
        const envs = listEnvironments(readVault());
        out.write(envs.length ? `${envs.map((e) => `  ${e}`).join('\n')}\n` : '  (no environments)\n');
        return 0;
      }
      default:
        throw new UsageError(`Unknown command: ${args.command}`);
    }
  } catch (e) {
    if (e instanceof UsageError) {
      err.write(`Error: ${e.message}\n`);
      return 2;
    }
    err.write(`Error: ${e.message}\n`);
    return 1;
  }
}

module.exports = { run, parseArgs, HELP, PASSPHRASE_VAR };
