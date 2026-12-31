'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  encrypt, decrypt, parseEnvFile, serializeEnvFile, createVault, extractVault, upsertEnvironment, listEnvironments,
} = require('../src/vault');

test('encrypt gives base64, and a new salt and IV every time', () => {
  const a = encrypt('hello world', 'secret123');
  const b = encrypt('hello world', 'secret123');
  assert.match(a, /^[A-Za-z0-9+/=]+$/);
  assert.notEqual(a, b);
});

test('decrypt reverses encrypt', () => {
  const plaintext = 'DATABASE_URL=postgres://user:pass@localhost/db\nÑANDÚ=sí';
  assert.equal(decrypt(encrypt(plaintext, 'pw'), 'pw'), plaintext);
});

test('wrong passphrase, tampered and short data are rejected', () => {
  const enc = encrypt('SECRET_KEY=abc123', 'correct');
  assert.throws(() => decrypt(enc, 'wrong'), /wrong passphrase or tampered/);
  const bytes = Buffer.from(enc, 'base64');
  bytes[bytes.length - 1] ^= 1;
  assert.throws(() => decrypt(bytes.toString('base64'), 'correct'), /tampered/);
  assert.throws(() => decrypt('AAAA', 'correct'), /too short/);
});

test('parseEnvFile handles comments, quotes, blanks, export and CRLF', () => {
  const content = '# comment\r\nA=1\r\n\r\nB="with spaces"\nC=\'single\'\nexport D=exported\n  E  =  trimmed  \nnot a pair\n';
  assert.deepEqual(parseEnvFile(content), { A: '1', B: 'with spaces', C: 'single', D: 'exported', E: 'trimmed' });
  assert.deepEqual(parseEnvFile(''), {});
});

test('serializeEnvFile quotes values that need it', () => {
  assert.equal(serializeEnvFile({ A: '1', B: 'two words', C: 'x#y' }), 'A=1\nB="two words"\nC="x#y"\n');
});

test('a vault holds several environments', () => {
  const vault = createVault({ development: 'A=1\n', production: 'A=2\n' }, 'pw');
  assert.deepEqual(listEnvironments(vault), ['development', 'production']);
  assert.equal(extractVault(vault, 'pw', 'production'), 'A=2\n');
  assert.deepEqual(extractVault(vault, 'pw'), { development: 'A=1\n', production: 'A=2\n' });
  assert.throws(() => extractVault(vault, 'pw', 'staging'), /'staging' not found.*development, production/);
  assert.throws(() => extractVault('{}', 'pw', 'x'), /missing environments/);
});

test('upsertEnvironment keeps the other environments and the creation date', async () => {
  const first = JSON.parse(upsertEnvironment(null, 'dev', 'A=1\n', 'pw'));
  await new Promise((r) => setTimeout(r, 5));
  const second = JSON.parse(upsertEnvironment(JSON.stringify(first), 'prod', 'A=2\n', 'pw'));
  assert.equal(second.version, 1);
  assert.equal(second.created, first.created);
  assert.ok(second.updated >= first.updated);
  assert.deepEqual(Object.keys(second.environments), ['dev', 'prod']);
  assert.equal(second.environments.dev, first.environments.dev);
  assert.equal(extractVault(second, 'pw', 'prod'), 'A=2\n');
});

test('vaults made by 1.0.x still open', () => {
  const old = JSON.stringify({
    version: 1,
    created: '2026-11-03T00:00:00.000Z',
    environments: { default: encrypt('K=v\n', 'pw') },
  });
  assert.equal(extractVault(old, 'pw', 'default'), 'K=v\n');
});
