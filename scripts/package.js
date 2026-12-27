// Paquet pour le Chrome Web Store : `npm run paquet` → dist/linfirmerie-<version>.zip.
// N'embarque que le code de l'extension (pas de tests, dev, docs, scripts, Markdown).
// Écrivain zip minimal (deflate + CRC-32 de node:zlib), aucune dépendance.

import { readdirSync, readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { deflateRawSync, crc32 } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const INCLUDE = ['manifest.json', 'background.js', 'panel', 'src', 'fonts', 'icons'];

/** Chemins relatifs (séparateur /), triés, de tout ce qui part dans le paquet. */
export function packageFiles(rootUrl) {
  const root = fileURLToPath(rootUrl);
  const out = [];
  const walk = (rel) => {
    const abs = path.join(root, rel);
    if (statSync(abs).isDirectory()) {
      for (const name of readdirSync(abs)) walk(`${rel}/${name}`);
    } else if (!rel.endsWith('.md')) {
      out.push(rel);
    }
  };
  for (const entry of INCLUDE) walk(entry);
  return out.sort();
}

/** @param {{name: string, data: Buffer}[]} entries  @returns {Buffer} */
export function zip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const comp = deflateRawSync(data, { level: 9 });
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version
    local.writeUInt16LE(0x0800, 6); // noms en UTF-8
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(0, 10); // heure DOS fixe : paquet reproductible
    local.writeUInt16LE(0x21, 12); // 1980-01-01
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x21, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(comp.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, comp);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + comp.length;
  }
  const centralBuf = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralBuf, end]);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const rootUrl = new URL('..', import.meta.url);
  const root = fileURLToPath(rootUrl);
  const { version } = JSON.parse(readFileSync(path.join(root, 'manifest.json')));
  const files = packageFiles(rootUrl);
  const buf = zip(files.map((name) => ({ name, data: readFileSync(path.join(root, name)) })));
  mkdirSync(path.join(root, 'dist'), { recursive: true });
  const out = path.join(root, 'dist', `linfirmerie-${version}.zip`);
  writeFileSync(out, buf);
  console.log(`${files.length} fichiers → ${path.relative(root, out)} (${(buf.length / 1024).toFixed(0)} Ko)`);
}
