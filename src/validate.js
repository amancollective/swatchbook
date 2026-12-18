// Checks brand.json and fills in defaults. Errors are plain sentences that say
// where the problem is and how to fix it.

import { normalHex } from './colour.js';

export class BrandError extends Error {
  constructor(problems) {
    super(`Your settings file needs a few fixes:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    this.problems = problems;
  }
}

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const list = (v) => (Array.isArray(v) ? v : v == null ? [] : null);

// Links may be web addresses, email addresses or files next to brand.json.
export function safeUrl(value) {
  const s = str(value);
  if (!s) return null;
  if (/^https?:\/\/[^\s"'<>]+$/i.test(s)) return s;
  if (/^mailto:[^\s"'<>@]+@[^\s"'<>]+$/i.test(s)) return s;
  return null;
}

// A file path inside the project: relative, forward slashes, no "..".
export function safePath(value) {
  const s = str(value).replace(/\\/g, '/');
  if (!s || s.startsWith('/') || /^[a-z]+:/i.test(s) || s.split('/').some((p) => p === '..' || p === '')) return null;
  if (/[<>"'`]/.test(s)) return null;
  return s.replace(/^\.\//, '');
}

const FONT_TYPES = /\.(woff2?|ttf|otf)$/i;

/**
 * @param {object} raw            the parsed brand.json
 * @param {(path: string) => boolean} exists  whether a file exists, relative to brand.json
 * @returns {{ brand: object, files: string[] }}  the checked brand and every file to copy
 */
export function validate(raw, exists = () => true) {
  const problems = [];
  const files = new Set();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new BrandError(['The file should hold one set of settings between { and }.']);

  const file = (value, where) => {
    const p = safePath(value);
    if (!p) { problems.push(`${where}: "${str(value)}" isn't a file path Swatchbook can use. Use a path next to brand.json, like "brand/logo.svg".`); return null; }
    if (!exists(p)) { problems.push(`${where}: can't find the file "${p}". Check the name and that it's in your repository.`); return null; }
    files.add(p);
    return p;
  };
  const colourOf = (value, where, fallback) => {
    if (value == null || value === '') return fallback;
    const h = normalHex(value);
    if (!h) problems.push(`${where}: "${value}" isn't a colour. Use a hex code like "#1A73E8".`);
    return h || fallback;
  };
  const items = (value, where) => {
    const l = list(value);
    if (!l) { problems.push(`${where} should be a list, between [ and ].`); return []; }
    return l;
  };

  const name = str(raw.name);
  if (!name) problems.push('Add a "name": the brand\'s name, shown at the top of the page.');

  // Colours
  const colours = items(raw.colours ?? raw.colors, '"colours"').map((c, i) => {
    const where = `Colour ${i + 1}${c?.name ? ` ("${str(c.name)}")` : ''}`;
    const hex = normalHex(c?.hex);
    if (!str(c?.name)) problems.push(`${where}: add a "name".`);
    if (!hex) problems.push(`${where}: "hex" should be a colour code like "#1A73E8".`);
    const cmyk = c?.cmyk == null ? null : (Array.isArray(c.cmyk) && c.cmyk.length === 4 && c.cmyk.every((v) => Number.isFinite(v) && v >= 0 && v <= 100) ? c.cmyk.map(Number) : (problems.push(`${where}: "cmyk" should be four numbers from 0 to 100, like [0, 80, 95, 0].`), null));
    return { name: str(c?.name), hex: hex || '#000000', use: str(c?.use), group: str(c?.group) || 'Colours', cmyk, pantone: str(c?.pantone) };
  });
  if (!colours.length) problems.push('Add at least one colour under "colours".');

  // Logos
  const logos = items(raw.logos, '"logos"').map((l, i) => {
    const where = `Logo ${i + 1}${l?.name ? ` ("${str(l.name)}")` : ''}`;
    const fileList = items(l?.files, `${where} "files"`).map((f, j) => {
      const path = file(typeof f === 'string' ? f : f?.path, `${where}, file ${j + 1}`);
      const label = str(f?.label) || (path ? path.split('.').pop().toUpperCase() : '');
      return path ? { path, label } : null;
    }).filter(Boolean);
    if (!str(l?.name)) problems.push(`${where}: add a "name", like "Main logo".`);
    if (!fileList.length) problems.push(`${where}: add at least one file under "files".`);
    const preview = l?.preview ? file(l.preview, `${where} "preview"`) : fileList.find((f) => /\.(svg|png|jpe?g|webp|gif)$/i.test(f.path))?.path;
    if (fileList.length && !preview) problems.push(`${where}: none of its files is a picture. Add an SVG or PNG, or a "preview" image.`);
    return { name: str(l?.name), use: str(l?.use), background: colourOf(l?.background, `${where} "background"`, '#FFFFFF'), files: fileList, preview };
  });

  // Type
  const type = items(raw.type ?? raw.fonts, '"type"').map((t, i) => {
    const where = `Font ${i + 1}${t?.name ? ` ("${str(t.name)}")` : ''}`;
    if (!str(t?.name)) problems.push(`${where}: add a "name", like "Inter".`);
    const fontFiles = items(t?.files, `${where} "files"`).map((f, j) => {
      const p = file(f, `${where}, file ${j + 1}`);
      if (p && !FONT_TYPES.test(p)) problems.push(`${where}, file ${j + 1}: "${p}" should be a .woff2, .woff, .ttf or .otf file.`);
      return p;
    }).filter(Boolean);
    const weights = (list(t?.weights) || []).map(Number).filter((w) => Number.isInteger(w) && w >= 100 && w <= 900);
    const link = t?.link ? safeUrl(t.link) : null;
    if (t?.link && !link) problems.push(`${where}: "link" should start with https://.`);
    return {
      name: str(t?.name), role: str(t?.role), weights: weights.length ? weights : [400],
      sample: str(t?.sample) || 'The quick brown fox jumps over the lazy dog.',
      fallback: str(t?.fallback).replace(/[^\w\s,'"-]/g, '') || 'system-ui, sans-serif',
      files: fontFiles, link, licence: str(t?.licence ?? t?.license),
    };
  });

  // Voice and rules
  const v = raw.voice || {};
  const voice = { summary: str(v.summary), do: (list(v.do) || []).map(str).filter(Boolean), dont: (list(v.dont) || []).map(str).filter(Boolean) };
  const rules = items(raw.rules, '"rules"').map((r) => ({ title: str(r?.title), text: str(r?.text) })).filter((r) => r.title || r.text);

  // Downloads
  const downloads = items(raw.downloads, '"downloads"').map((d, i) => {
    const where = `Download ${i + 1}${d?.label ? ` ("${str(d.label)}")` : ''}`;
    if (d?.url) {
      const url = safeUrl(d.url);
      if (!url) problems.push(`${where}: "url" should start with https://.`);
      return url ? { label: str(d.label) || url, note: str(d.note), url } : null;
    }
    const path = file(d?.path, where);
    return path ? { label: str(d.label) || path.split('/').pop(), note: str(d.note), path } : null;
  }).filter(Boolean);

  // Contact
  const c = raw.contact || {};
  const email = str(c.email);
  if (email && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) problems.push('"contact" "email" doesn\'t look like an email address.');
  const contactUrl = c.url ? safeUrl(c.url) : null;
  if (c.url && !contactUrl) problems.push('"contact" "url" should start with https://.');
  const contact = { name: str(c.name), email: problems.some((p) => p.includes('email address')) ? '' : email, url: contactUrl };

  // Page colours: the brand's own, unless set.
  const th = raw.theme || {};
  const theme = {
    background: colourOf(th.background, '"theme" "background"', '#FFFFFF'),
    text: colourOf(th.text, '"theme" "text"', '#16161A'),
    accent: colourOf(th.accent, '"theme" "accent"', colours[0]?.hex || '#16161A'),
  };

  const updated = str(raw.updated);
  if (updated && !/^\d{4}-\d{2}-\d{2}$/.test(updated)) problems.push('"updated" should be a date like "2026-12-18".');

  if (problems.length) throw new BrandError(problems);
  return {
    brand: {
      name, tagline: str(raw.tagline), intro: str(raw.intro), updated: updated || null,
      colours, logos, type, voice, rules, downloads, contact, theme,
      credit: raw.credit !== false, lang: /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(str(raw.lang)) ? str(raw.lang) : 'en',
    },
    files: [...files],
  };
}
