import test from 'node:test';
import assert from 'node:assert/strict';
import { validate, BrandError, safeUrl, safePath } from '../src/validate.js';

const minimal = { name: 'Acme', colours: [{ name: 'Blue', hex: '#1A73E8' }] };

test('accepts a small settings file and fills in defaults', () => {
  const { brand, files } = validate(minimal);
  assert.equal(brand.name, 'Acme');
  assert.equal(brand.colours[0].hex, '#1A73E8');
  assert.deepEqual(brand.logos, []);
  assert.deepEqual(files, []);
});

test('lists every problem in plain sentences', () => {
  try {
    validate({ colours: [{ name: 'Bad', hex: 'blue-ish' }], logos: [{ name: 'Logo', files: [{ path: '../secret.svg' }] }] });
    assert.fail('should have thrown');
  } catch (e) {
    assert.ok(e instanceof BrandError);
    assert.ok(e.problems.length >= 3, e.message);
    assert.match(e.message, /should be a colour code/);
    assert.match(e.message, /isn't a file path/);
  }
});

test('says when a file is missing', () => {
  assert.throws(() => validate({ ...minimal, logos: [{ name: 'Logo', files: [{ path: 'logo.svg' }] }] }, () => false), /can't find the file "logo.svg"/);
});

test('collects the files to copy', () => {
  const { files } = validate({ ...minimal, logos: [{ name: 'Logo', files: [{ path: './brand/logo.svg' }] }] });
  assert.deepEqual(files, ['brand/logo.svg']);
});

test('only allows safe links', () => {
  assert.equal(safeUrl('https://example.com/a'), 'https://example.com/a');
  assert.equal(safeUrl('mailto:hi@example.com'), 'mailto:hi@example.com');
  assert.equal(safeUrl('javascript:alert(1)'), null);
  assert.equal(safeUrl('https://example.com/"onmouseover=x'), null);
});

test('only allows paths inside the project', () => {
  assert.equal(safePath('logos/a.svg'), 'logos/a.svg');
  assert.equal(safePath('./a.svg'), 'a.svg');
  assert.equal(safePath('../a.svg'), null);
  assert.equal(safePath('/etc/passwd'), null);
  assert.equal(safePath('C:\\logo.svg'), null);
  assert.equal(safePath('a"b.svg'), null);
});
