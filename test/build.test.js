import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, parseArgs, readJson } from '../build.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

test('reads command line options', () => {
  assert.deepEqual(parseArgs(['--config', 'a.json', '--out', 'site']).config, 'a.json');
  assert.equal(parseArgs(['--serve']).serve, true);
});

test('points to the line with a JSON mistake', () => {
  assert.throws(() => readJson('{\n  "name": "x",\n}', 'brand.json'), /line 3/);
});

test('builds the example brand into a folder', (t) => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'swatchbook-build-'));
  t.after(() => fs.rmSync(out, { recursive: true, force: true }));
  build({ config: path.join(root, 'examples/northwind/brand.json'), out, now: new Date(2026, 0, 2) });
  for (const f of ['index.html', 'northwind-canoe-co-colours.css', 'northwind-canoe-co-colours.ase', 'northwind-canoe-co-brand-kit.zip', 'files/logos/northwind-logo.svg', '_swatchbook/brand.css', '.nojekyll']) {
    assert.ok(fs.existsSync(path.join(out, f)), `missing ${f}`);
  }
  // A second build into the same folder is fine.
  build({ config: path.join(root, 'examples/northwind/brand.json'), out });
});

test('refuses to empty a folder it did not make', (t) => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'swatchbook-keep-'));
  t.after(() => fs.rmSync(out, { recursive: true, force: true }));
  fs.writeFileSync(path.join(out, 'important.txt'), 'keep me');
  assert.throws(() => build({ config: path.join(root, 'examples/northwind/brand.json'), out }));
  assert.ok(fs.existsSync(path.join(out, 'important.txt')));
});

test('builds Swatchbook\'s own brand page', (t) => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'swatchbook-own-'));
  t.after(() => fs.rmSync(out, { recursive: true, force: true }));
  build({ config: path.join(root, 'brand.json'), out });
  assert.match(fs.readFileSync(path.join(out, 'index.html'), 'utf8'), /Swatchbook/);
});
