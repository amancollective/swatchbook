#!/usr/bin/env node
// Builds the brand page from brand.json.
//
//   node build.mjs                       build brand.json into dist/
//   node build.mjs --serve               build, preview at http://localhost:4321 and rebuild on save
//   node build.mjs --config path/brand.json --out folder

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { validate, BrandError } from './src/validate.js';
import { render, outPath } from './src/render.js';
import { coloursCss, tokensJson, gpl, ase, zip, slug } from './src/exports.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const MARK = '.swatchbook-build';

export function parseArgs(argv) {
  const opts = { config: 'brand.json', out: 'dist', serve: false, port: 4321 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--serve') opts.serve = true;
    else if (a === '--config') opts.config = argv[++i];
    else if (a === '--out') opts.out = argv[++i];
    else if (a === '--port') opts.port = Number(argv[++i]);
    else if (a === '--help' || a === '-h') opts.help = true;
    else throw new Error(`I don't know the option "${a}". Try --help.`);
  }
  if (!opts.config || !opts.out) throw new Error('--config and --out each need a value after them.');
  return opts;
}

// Reads JSON and turns a syntax error into a line and column.
export function readJson(text, name) {
  try {
    return JSON.parse(text);
  } catch (err) {
    const m = /position (\d+)/.exec(err.message);
    let where = '';
    if (m) {
      const before = text.slice(0, Number(m[1]));
      where = ` near line ${before.split('\n').length}, column ${before.length - before.lastIndexOf('\n')}`;
    }
    throw new Error(`${name} isn't valid JSON${where}. Look for a missing comma or quote mark, or an extra comma before } or ].`);
  }
}

// Empties the output folder, but only if it's empty already or one we made.
function prepareOut(out) {
  if (fs.existsSync(out)) {
    const entries = fs.readdirSync(out);
    if (entries.length && !entries.includes(MARK)) throw new Error(`The folder "${out}" already has other files in it. Choose an empty folder with --out.`);
    fs.rmSync(out, { recursive: true, force: true });
  }
  fs.mkdirSync(path.join(out, '_swatchbook'), { recursive: true });
  fs.writeFileSync(path.join(out, MARK), 'Made by Swatchbook. This folder is emptied on every build.\n');
}

export function build({ config = 'brand.json', out = 'dist', now = new Date() } = {}) {
  const configPath = path.resolve(config);
  if (!fs.existsSync(configPath)) throw new Error(`Can't find ${config}. Run this from your project folder, or point to it with --config.`);
  const base = path.dirname(configPath);
  const raw = readJson(fs.readFileSync(configPath, 'utf8'), path.basename(config));
  const exists = (p) => { try { return fs.statSync(path.join(base, p)).isFile(); } catch { return false; } };
  const { brand, files } = validate(raw, exists);

  const outDir = path.resolve(out);
  if (outDir === base || base.startsWith(outDir + path.sep)) throw new Error('The output folder can\'t hold your settings file. Use a separate folder, like dist.');
  prepareOut(outDir);

  for (const f of files) {
    const dest = path.join(outDir, outPath(f));
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(base, f), dest);
  }

  const name = slug(brand.name);
  const generated = [
    { name: `${name}-colours.css`, label: 'Colours for CSS', note: 'Custom properties for websites.', data: coloursCss(brand) },
    { name: `${name}-tokens.json`, label: 'Design tokens', note: 'For Figma token plugins and Style Dictionary.', data: tokensJson(brand) },
    { name: `${name}-colours.ase`, label: 'Adobe swatches', note: 'Load into Illustrator, Photoshop or InDesign.', data: ase(brand) },
    { name: `${name}-colours.gpl`, label: 'Palette for GIMP and Inkscape', note: 'A plain palette file.', data: gpl(brand) },
  ];
  for (const g of generated) fs.writeFileSync(path.join(outDir, g.name), g.data);

  const kit = `${name}-brand-kit.zip`;
  const entries = [];
  const seen = new Set();
  const put = (folder, file) => {
    if (seen.has(file)) return;
    seen.add(file);
    let n = `${name}-brand-kit/${folder}/${path.posix.basename(file)}`;
    for (let i = 2; entries.some((e) => e.name === n); i++) n = `${name}-brand-kit/${folder}/${i}-${path.posix.basename(file)}`;
    entries.push({ name: n, data: fs.readFileSync(path.join(base, file)) });
  };
  for (const l of brand.logos) for (const f of l.files) put('logos', f.path);
  for (const t of brand.type) for (const f of t.files) put('fonts', f);
  for (const d of brand.downloads) if (d.path) put('downloads', d.path);
  for (const g of generated) entries.push({ name: `${name}-brand-kit/colours/${g.name}`, data: g.data });
  fs.writeFileSync(path.join(outDir, kit), zip(entries, now));

  const updated = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const { html, css } = render(brand, { generated, kit, updated });
  fs.writeFileSync(path.join(outDir, 'index.html'), html);
  fs.writeFileSync(path.join(outDir, '_swatchbook', 'brand.css'), css);
  for (const f of ['page.css', 'copy.js']) fs.copyFileSync(path.join(here, 'src', 'page', f), path.join(outDir, '_swatchbook', f));
  for (const f of ['inter.woff2', 'jetbrains-mono.woff2']) fs.copyFileSync(path.join(here, 'assets', 'fonts', f), path.join(outDir, '_swatchbook', f));
  fs.writeFileSync(path.join(outDir, '.nojekyll'), '');
  return { brand, outDir, files: files.length + generated.length + 1 };
}

// ---------- Preview server ----------

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.json': 'application/json', '.zip': 'application/zip', '.pdf': 'application/pdf' };

function serve(opts) {
  const outDir = path.resolve(opts.out);
  let lastError = null;
  const rebuild = () => {
    try {
      const r = build(opts);
      lastError = null;
      console.log(`Built ${r.brand.name} at ${new Date().toLocaleTimeString()}.`);
    } catch (err) {
      lastError = err.message;
      console.error(`\n${err.message}\n`);
    }
  };
  rebuild();
  const server = http.createServer((req, res) => {
    if (lastError) {
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      return res.end(`Swatchbook couldn't build the page.\n\n${lastError}\n\nFix brand.json and save. This page reloads when you refresh.`);
    }
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(outDir, path.normalize(p));
    if (!file.startsWith(outDir + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(opts.port, '127.0.0.1', () => console.log(`Preview at http://localhost:${opts.port}. Edit brand.json and refresh. Press Ctrl+C to stop.`));
  let timer;
  const base = path.dirname(path.resolve(opts.config));
  fs.watch(base, { recursive: true }, (_, f) => {
    if (!f || path.resolve(base, f).startsWith(outDir) || f.includes('node_modules') || f.startsWith('.git')) return;
    clearTimeout(timer);
    timer = setTimeout(rebuild, 150);
  });
}

// ---------- Command line ----------

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.help) {
      console.log('Usage: node build.mjs [--serve] [--config brand.json] [--out dist] [--port 4321]');
    } else if (opts.serve) {
      serve(opts);
    } else {
      const r = build(opts);
      console.log(`Built the ${r.brand.name} brand page into ${path.relative(process.cwd(), r.outDir) || '.'} (${r.files} files). Open index.html there, or publish the folder.`);
    }
  } catch (err) {
    console.error(err instanceof BrandError ? `\n${err.message}\n` : `\n${err.message}\n`);
    process.exit(1);
  }
}
