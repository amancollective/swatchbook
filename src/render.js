// Turns checked settings into the brand page: one HTML file and one CSS file.
// Every value from the settings is escaped here.

import { describe, contrast, rating, textOn } from './colour.js';
import { slug } from './exports.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cssName = (s) => String(s).replace(/["'\\;{}<>\n\r]/g, '');
const fileName = (p) => p.split('/').pop();
const MAX_CONTRAST = 8;

// Where each project file ends up in the built site.
export const outPath = (p) => `files/${p}`;

function dateText(iso, lang) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/**
 * @param {object} brand    from validate()
 * @param {object} opts     { generated: [{ name, label, note }], updated: 'YYYY-MM-DD', kit: 'name.zip' }
 * @returns {{ html: string, css: string }}
 */
export function render(brand, opts = {}) {
  const css = [];
  const sections = [];
  const nav = [];
  const add = (id, title, body) => { nav.push([id, title]); sections.push(`<section id="${id}" aria-labelledby="${id}-h"><h2 id="${id}-h">${esc(title)}</h2>${body}</section>`); };

  // Logos
  if (brand.logos.length) {
    add('logos', 'Logos', `<div class="logos">${brand.logos.map((l, i) => {
      css.push(`.logo-${i} { background: ${l.background}; }`);
      return `<figure class="logo-card">
  <div class="logo-stage logo-${i}"><img src="${esc(outPath(l.preview))}" alt="${esc(l.name)}" loading="lazy"></div>
  <figcaption><h3>${esc(l.name)}</h3>${l.use ? `<p>${esc(l.use)}</p>` : ''}
  <p class="files">${l.files.map((f) => `<a href="${esc(outPath(f.path))}" download>${esc(f.label)}</a>`).join('')}</p></figcaption>
</figure>`;
    }).join('\n')}</div>`);
  }

  // Colours, grouped
  const groups = [...new Set(brand.colours.map((c) => c.group))];
  add('colours', 'Colours', groups.map((g) => `${groups.length > 1 ? `<h3>${esc(g)}</h3>` : ''}<div class="swatches">${brand.colours.map((c, i) => [c, i]).filter(([c]) => c.group === g).map(([c, i]) => {
    const d = describe(c.hex);
    const cmyk = c.cmyk || d.cmyk;
    css.push(`.sw-${i} { background: ${c.hex}; color: ${textOn(c.hex)}; }`);
    const code = (label, value) => `<li><span>${label}</span><button type="button" class="copy" data-copy="${esc(value)}" aria-label="Copy ${label} for ${esc(c.name)}">${esc(value)}</button></li>`;
    return `<article class="swatch">
  <div class="chip sw-${i}"><span>${esc(c.name)}</span></div>
  <ul class="codes">${code('HEX', d.hex)}${code('RGB', d.rgb.join(', '))}${code('HSL', `${d.hsl[0]}°, ${d.hsl[1]}%, ${d.hsl[2]}%`)}${code(c.cmyk ? 'CMYK' : 'CMYK*', cmyk.join(', '))}${c.pantone ? code('Pantone', c.pantone) : ''}</ul>
  ${c.use ? `<p class="use">${esc(c.use)}</p>` : ''}
</article>`;
  }).join('')}</div>`).join('') + (brand.colours.some((c) => !c.cmyk) ? '<p class="small">* CMYK marked with a star is a screen estimate. For print, ask your printer to match the HEX code, or use the brand\'s own CMYK values.</p>' : ''));

  // Contrast
  if (brand.colours.length > 1) {
    const cs = brand.colours.slice(0, MAX_CONTRAST);
    const rows = cs.map((bg, i) => `<tr><th scope="row">${esc(bg.name)}</th>${cs.map((fg, j) => {
      if (i === j) return '<td class="same" aria-label="Same colour"></td>';
      const r = contrast(bg.hex, fg.hex), rt = rating(r);
      css.push(`.ct-${i}-${j} { background: ${bg.hex}; color: ${fg.hex}; }`);
      return `<td class="ct ct-${i}-${j} ${rt.level === 'Fail' ? 'fail' : ''}" title="${esc(fg.name)} on ${esc(bg.name)}: ${rt.use}"><b>Aa</b><span>${r.toFixed(1)}</span><small>${rt.level}</small></td>`;
    }).join('')}</tr>`).join('');
    add('contrast', 'Colour pairs', `<p class="lead">Text colour across the top, background down the side. <b>AA</b> and <b>AAA</b> are fine for any text. <b>AA Large</b> is for big headings and icons only. Pairs marked <b>Fail</b> are for decoration, never text.</p>
<div class="table-wrap"><table class="contrast"><thead><tr><th scope="col"><span class="sr">Background</span></th>${cs.map((c) => `<th scope="col">${esc(c.name)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>${brand.colours.length > MAX_CONTRAST ? `<p class="small">Showing the first ${MAX_CONTRAST} colours.</p>` : ''}`);
  }

  // Type
  if (brand.type.length) {
    const faces = [];
    add('type', 'Type', brand.type.map((t, i) => {
      const family = `brand-${i}-${slug(t.name)}`;
      t.files.forEach((f, j) => {
        const ext = f.split('.').pop().toLowerCase();
        const format = { woff2: 'woff2', woff: 'woff', ttf: 'truetype', otf: 'opentype' }[ext];
        const weight = t.files.length === t.weights.length ? t.weights[j] : '100 900';
        faces.push(`@font-face { font-family: '${family}'; src: url('../${outPath(f)}') format('${format}'); font-weight: ${weight}; font-display: swap; }`);
      });
      css.push(`.font-${i} { font-family: ${t.files.length ? `'${family}', ` : `'${cssName(t.name)}', `}${cssName(t.fallback)}; }`);
      const included = t.files.length
        ? `<p class="files">${t.files.map((f) => `<a href="${esc(outPath(f))}" download>${esc(fileName(f))}</a>`).join('')}</p>`
        : `<p class="small">The font files aren't included here${t.link ? '' : ', so this preview uses a stand-in if the font isn\'t installed'}.</p>`;
      return `<article class="font">
  <div class="font-meta"><h3>${esc(t.name)}</h3>${t.role ? `<p class="role">${esc(t.role)}</p>` : ''}<p class="small">Weights: ${t.weights.join(', ')}${t.licence ? ` · ${esc(t.licence)}` : ''}</p>${t.link ? `<p><a href="${esc(t.link)}" rel="noopener">Get ${esc(t.name)}</a></p>` : ''}${included}</div>
  <div class="font-show font-${i}">
    <p class="big">Aa Bb Cc</p>
    ${t.weights.map((w) => { css.push(`.w-${w} { font-weight: ${w}; }`); return `<p class="sample w-${w}"><span class="small mono">${w}</span> ${esc(t.sample)}</p>`; }).join('')}
    <p class="glyphs">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz<br>0123456789 &amp;?!@£$€%</p>
  </div>
</article>`;
    }).join(''));
    css.unshift(...faces);
  }

  // Voice
  const v = brand.voice;
  if (v.summary || v.do.length || v.dont.length) {
    add('voice', 'Voice', `${v.summary ? `<p class="lead">${esc(v.summary)}</p>` : ''}<div class="dodont">
${v.do.length ? `<div class="do"><h3>Do</h3><ul>${v.do.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
${v.dont.length ? `<div class="dont"><h3>Don't</h3><ul>${v.dont.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}</div>`);
  }

  // Rules
  if (brand.rules.length) {
    add('rules', 'Using the brand', `<div class="rules">${brand.rules.map((r) => `<article>${r.title ? `<h3>${esc(r.title)}</h3>` : ''}${r.text ? `<p>${esc(r.text)}</p>` : ''}</article>`).join('')}</div>`);
  }

  // Downloads
  const gen = opts.generated || [];
  const all = [
    ...(opts.kit ? [{ href: opts.kit, label: 'Everything in one zip', note: 'Logos, fonts, colour files and the downloads below.', main: true }] : []),
    ...gen.map((g) => ({ href: g.name, label: g.label, note: g.note })),
    ...brand.downloads.map((d) => ({ href: d.url || outPath(d.path), label: d.label, note: d.note, external: !!d.url })),
  ];
  add('downloads', 'Downloads', `<ul class="downloads">${all.map((d) => `<li${d.main ? ' class="main"' : ''}><a href="${esc(d.href)}"${d.external ? ' rel="noopener"' : ' download'}>${esc(d.label)}</a>${d.note ? `<span>${esc(d.note)}</span>` : ''}</li>`).join('')}</ul>`);

  // Contact
  const c = brand.contact;
  if (c.name || c.email || c.url) {
    add('contact', 'Questions', `<p class="lead">Not sure which logo or colour to use? Ask${c.name ? ` ${esc(c.name)}` : ''} before you publish.</p><p>${[c.email && `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`, c.url && `<a href="${esc(c.url)}" rel="noopener">${esc(c.url.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a>`].filter(Boolean).join(' · ')}</p>`);
  }

  const t = brand.theme;
  const soft = textOn(t.background) === '#000000' ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.08)';
  css.unshift(`:root { --bg: ${t.background}; --text: ${t.text}; --accent: ${t.accent}; --on-accent: ${textOn(t.accent)}; --soft: ${soft}; }`);

  const hero = brand.logos[0];
  const updated = brand.updated || opts.updated;
  const html = `<!doctype html>
<html lang="${esc(brand.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(brand.name)} brand guidelines</title>
<meta name="description" content="${esc(brand.tagline || `Logos, colours, type and downloads for ${brand.name}.`)}">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
${hero ? `<link rel="icon" href="${esc(outPath(hero.preview))}">` : ''}
<link rel="stylesheet" href="_swatchbook/page.css">
<link rel="stylesheet" href="_swatchbook/brand.css">
<script src="_swatchbook/copy.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to the guidelines</a>
<header class="hero">
  <div class="hero-inner">
    ${hero ? `<div class="hero-logo logo-0"><img src="${esc(outPath(hero.preview))}" alt="${esc(brand.name)}"></div>` : ''}
    <div>
      <p class="kicker">Brand guidelines</p>
      <h1>${esc(brand.name)}</h1>
      ${brand.tagline ? `<p class="tagline">${esc(brand.tagline)}</p>` : ''}
      ${brand.intro ? `<p class="intro">${esc(brand.intro)}</p>` : ''}
      ${updated ? `<p class="small">Updated ${esc(dateText(updated, brand.lang))}</p>` : ''}
    </div>
  </div>
  <nav aria-label="Sections"><ul>${nav.map(([id, title]) => `<li><a href="#${id}">${esc(title)}</a></li>`).join('')}</ul></nav>
</header>
<main id="main">
${sections.join('\n')}
</main>
<footer class="foot">${brand.credit ? '<p>Made with <a href="https://github.com/amancollective/swatchbook" rel="noopener">Swatchbook</a></p>' : ''}</footer>
<div class="toast" role="status" aria-live="polite"></div>
</body>
</html>
`;
  return { html, css: [...new Set(css)].join('\n') + '\n' };
}
