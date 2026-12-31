'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { run } = require('../src/cli');
const { version } = require('../package.json');

const BIN = path.join(__dirname, '..', 'bin', 'env-vault-sync.js');

function project(files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'evs-'));
  for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), content);
  return dir;
}

function sink() {
  const s = {
    text: '',
    write(chunk) {
      s.text += chunk;
      return true;
    },
  };
  return s;
}

function cli(args, cwd, env = { ENV_VAULT_PASSPHRASE: 'team-secret' }) {
  const stdout = sink();
  const stderr = sink();
  const code = run(args, { cwd, env, stdout, stderr });
  return { code, out: stdout.text, err: stderr.text };
}

const read = (dir, name) => fs.readFileSync(path.join(dir, name), 'utf8');

test('the installed command runs', () => {
  const res = spawnSync(process.execPath, [BIN, '--version'], { encoding: 'utf8' });
  assert.equal(res.status, 0, res.stderr);
  assert.equal(res.stdout.trim(), version);
});

test('encrypt then decrypt on another machine gives the same .env', () => {
  const dir = project({ '.env': 'API_KEY=abc\nDB_URL="postgres://x"\n' });
  const enc = cli(['encrypt'], dir);
  assert.equal(enc.code, 0, enc.err);
  assert.match(enc.out, /Encrypted 2 variable\(s\) from \.env into \.env\.vault \[env: default\]/);
  const vault = read(dir, '.env.vault');
  assert.ok(!vault.includes('abc'), 'the vault must not contain plain values');

  const other = project({ '.env.vault': vault });
  const dec = cli(['decrypt'], other);
  assert.equal(dec.code, 0, dec.err);
  assert.equal(read(other, '.env'), 'API_KEY=abc\nDB_URL="postgres://x"\n');
});

test('environments live side by side in one vault', () => {
  const dir = project({ '.env': 'A=dev\n', '.env.production': 'A=prod\n' });
  cli(['encrypt', '--env', 'development'], dir);
  cli(['encrypt', '--env', 'production', '--file', '.env.production'], dir);
  assert.equal(cli(['list-envs'], dir).out, '  development\n  production\n');
  cli(['decrypt', '--env', 'production', '--file', 'prod.env'], dir);
  assert.equal(read(dir, 'prod.env'), 'A=prod\n');
});

test('decrypt does not overwrite a different .env without --force', () => {
  const dir = project({ '.env': 'A=1\n' });
  cli(['encrypt'], dir);
  fs.writeFileSync(path.join(dir, '.env'), 'A=changed locally\n');
  const res = cli(['decrypt'], dir);
  assert.equal(res.code, 1);
  assert.match(res.err, /already exists and differs/);
  assert.equal(read(dir, '.env'), 'A=changed locally\n');
  assert.equal(cli(['decrypt', '--force'], dir).code, 0);
  assert.equal(read(dir, '.env'), 'A=1\n');
});

test('diff shows keys only, unless --show-values', () => {
  const dir = project({ '.env': 'SAME=1\nCHANGED=old\nGONE=x\n' });
  cli(['encrypt'], dir);
  fs.writeFileSync(path.join(dir, '.env'), 'SAME=1\nCHANGED=new-secret\nADDED=y\n');
  const res = cli(['diff'], dir);
  assert.equal(res.code, 3);
  assert.match(res.out, /\+ ADDED {2}\(only in \.env\)/);
  assert.match(res.out, /- GONE {2}\(only in the vault\)/);
  assert.match(res.out, /~ CHANGED {2}\(value differs\)/);
  assert.ok(!res.out.includes('new-secret'));
  assert.match(cli(['diff', '--show-values'], dir).out, /~ CHANGED: "old" -> "new-secret"/);
  fs.writeFileSync(path.join(dir, '.env'), 'SAME=1\nCHANGED=old\nGONE=x\n');
  const same = cli(['diff'], dir);
  assert.equal(same.code, 0);
  assert.match(same.out, /No differences/);
});

test('passphrase from --passphrase works too, and is required', () => {
  const dir = project({ '.env': 'A=1\n' });
  assert.equal(cli(['encrypt', '--passphrase', 'pw'], dir, {}).code, 0);
  assert.equal(cli(['decrypt', '--passphrase', 'pw', '--file', 'out.env'], dir, {}).code, 0);
  const missing = cli(['encrypt'], dir, {});
  assert.equal(missing.code, 2);
  assert.match(missing.err, /ENV_VAULT_PASSPHRASE/);
  const wrong = cli(['decrypt', '--passphrase', 'nope', '--force'], dir, {});
  assert.equal(wrong.code, 1);
  assert.match(wrong.err, /wrong passphrase/);
});

test('clear errors for missing files and bad usage', () => {
  const dir = project({});
  assert.match(cli(['encrypt'], dir).err, /File not found: \.env/);
  assert.match(cli(['list-envs'], dir).err, /Vault not found/);
  assert.equal(cli(['explode'], dir).code, 2);
  assert.equal(cli(['encrypt', '--env'], dir).code, 2);
  assert.equal(cli(['--nope'], dir).code, 2);
  assert.match(cli([], dir).out, /Usage:/);
});

test('process.argv style input from 1.0 still works', () => {
  const dir = project({ '.env': 'A=1\n' });
  const res = cli([process.execPath, BIN, 'encrypt'], dir);
  assert.equal(res.code, 0, res.err);
});
