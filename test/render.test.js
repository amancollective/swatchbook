import test from 'node:test';
import assert from 'node:assert/strict';
import { render, esc } from '../src/render.js';
import { validate } from '../src/validate.js';

test('escapes text so a settings file cannot inject code', () => {
  assert.equal(esc('<b>"x"</b>'), '&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
  const { brand } = validate({ name: '<script>alert(1)</script>', colours: [{ name: '<img src=x onerror=alert(1)>', hex: '#000000' }] });
  const { html } = render(brand, { generated: [], kit: 'x.zip', updated: '2026-01-01' });
  assert.ok(!html.includes('<script>alert'));
  assert.ok(!html.includes('<img src=x'));
});

test('builds every section that has content', () => {
  const { brand } = validate({
    name: 'Acme', colours: [{ name: 'Blue', hex: '#1A73E8' }, { name: 'Ink', hex: '#121212' }],
    voice: { summary: 'Plain.', do: ['Be short.'], dont: ['Shout.'] },
    contact: { name: 'Design team', url: 'https://example.com' },
  });
  const { html, css } = render(brand, { generated: [], kit: 'acme-brand-kit.zip', updated: '2026-01-01' });
  for (const id of ['colours-h', 'contrast-h', 'voice-h', 'downloads-h', 'contact-h']) assert.match(html, new RegExp(`id="${id}"`));
  assert.doesNotMatch(html, /id="logos-h"/);
  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /data-copy="#1A73E8"/);
  assert.equal(typeof css, 'string');
});
