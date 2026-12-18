import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { slug, coloursCss, tokensJson, gpl, ase, crc32, zip } from '../src/exports.js';
import { validate } from '../src/validate.js';

const { brand } = validate({ name: 'Acme Co.', colours: [{ name: 'Sky Blue', hex: '#1A73E8' }, { name: 'Ink', hex: '#121212' }] });

test('makes tidy file names', () => {
  assert.equal(slug('Acme Co.'), 'acme-co');
  assert.equal(slug('Café Noir'), 'cafe-noir');
  assert.equal(slug('!!!'), 'colour');
});

test('writes CSS, tokens and a GIMP palette', () => {
  assert.match(coloursCss(brand), /--sky-blue:\s*#1A73E8/);
  const tokens = JSON.parse(tokensJson(brand));
  assert.equal(JSON.stringify(tokens).includes('#1A73E8'), true);
  assert.match(gpl(brand), /^GIMP Palette/);
  assert.match(gpl(brand), / 26 115 232\tSky Blue/);
});

test('writes an Adobe swatch file', () => {
  const buf = ase(brand);
  assert.equal(buf.toString('ascii', 0, 4), 'ASEF');
  assert.equal(buf.readUInt32BE(8), 2);
});

test('checksums match the zip standard', () => {
  assert.equal(crc32(Buffer.from('123456789')), 0xCBF43926);
});

test('makes a zip that unzip can read', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'swatchbook-zip-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'kit.zip');
  fs.writeFileSync(file, zip([{ name: 'kit/a.txt', data: 'hello' }, { name: 'kit/b.txt', data: Buffer.from('world') }], new Date(2026, 0, 2)));
  const buf = fs.readFileSync(file);
  assert.equal(buf.readUInt32LE(0), 0x04034b50);
  try {
    const out = execFileSync('unzip', ['-t', file], { encoding: 'utf8' });
    assert.match(out, /No errors/);
  } catch (e) {
    if (e.code === 'ENOENT') t.skip('unzip is not installed');
    else throw e;
  }
});
