import test from 'node:test';
import assert from 'node:assert/strict';
import { normalHex, hexToRgb, rgbToHex, rgbToHsl, contrast, rating, textOn, describe } from '../src/colour.js';

test('reads hex codes in the usual forms', () => {
  assert.equal(normalHex('#ff3b30'), '#FF3B30');
  assert.equal(normalHex('ff3b30'), '#FF3B30');
  assert.equal(normalHex('#abc'), '#AABBCC');
  assert.equal(normalHex('red'), null);
  assert.equal(normalHex('#12345'), null);
});

test('converts between hex, RGB and HSL', () => {
  assert.deepEqual(hexToRgb('#FF3B30'), [255, 59, 48]);
  assert.equal(rgbToHex([255, 59, 48]), '#FF3B30');
  const [h, s, l] = rgbToHsl([255, 0, 0]);
  assert.equal(Math.round(h), 0); assert.equal(Math.round(s), 100); assert.equal(Math.round(l), 50);
});

test('works out contrast the way WCAG does', () => {
  assert.equal(Math.round(contrast('#000000', '#FFFFFF') * 10) / 10, 21);
  assert.equal(contrast('#777777', '#777777'), 1);
  assert.equal(rating(7.1).level, 'AAA');
  assert.equal(rating(4.6).level, 'AA');
  assert.equal(rating(3.2).level, 'AA Large');
  assert.equal(rating(2).level, 'Fail');
});

test('picks readable text for a swatch', () => {
  assert.equal(textOn('#FFFFFF'), '#000000');
  assert.equal(textOn('#121212'), '#FFFFFF');
  const d = describe('#FF3B30');
  assert.deepEqual(d.rgb, [255, 59, 48]);
  assert.ok(d.cmyk.every((v) => v >= 0 && v <= 100));
});
