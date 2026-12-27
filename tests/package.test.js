import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inflateRawSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { packageFiles, zip } from '../scripts/package.js';

const root = new URL('..', import.meta.url);

test('packageFiles: uniquement ce que le Store doit recevoir', () => {
  const files = packageFiles(root);
  for (const f of ['manifest.json', 'background.js', 'panel/panel.html', 'panel/panel.js', 'src/logic/card.js',
    'src/data/sources.js', 'fonts/Poppins-Regular.ttf', 'fonts/OFL.txt', 'icons/icon128.png', 'icons/tv.svg']) {
    assert.ok(files.includes(f), `${f} manquant`);
  }
  for (const f of files) {
    assert.doesNotMatch(f, /^(tests|dev|docs|scripts|node_modules|dist|\.git|\.superpowers)\//, f);
    assert.doesNotMatch(f, /\.md$/, f);
  }
  assert.deepEqual(files, [...files].sort());
});

test('zip: archive lisible (en-têtes, répertoire central, contenu)', () => {
  const entries = [{ name: 'a.txt', data: Buffer.from('bonjour bonjour bonjour') }, { name: 'd/b.json', data: Buffer.from('{}') }];
  const buf = zip(entries);
  assert.equal(buf.readUInt32LE(0), 0x04034b50);
  const eocd = buf.length - 22;
  assert.equal(buf.readUInt32LE(eocd), 0x06054b50);
  assert.equal(buf.readUInt16LE(eocd + 10), 2);
  // premier fichier : nom puis données compressées
  const nameLen = buf.readUInt16LE(26);
  const size = buf.readUInt32LE(18);
  assert.equal(buf.subarray(30, 30 + nameLen).toString(), 'a.txt');
  assert.equal(inflateRawSync(buf.subarray(30 + nameLen, 30 + nameLen + size)).toString(), 'bonjour bonjour bonjour');
});

test('manifest en version 1.0.0, alignée sur package.json', () => {
  const manifest = JSON.parse(readFileSync(new URL('manifest.json', root)));
  const pkg = JSON.parse(readFileSync(new URL('package.json', root)));
  assert.equal(manifest.version, '1.0.0');
  assert.equal(pkg.version, manifest.version);
  assert.equal(manifest.declarative_net_request, undefined, 'règle d\'en-têtes posée dynamiquement par background.js');
});
