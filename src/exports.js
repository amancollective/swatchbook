// Files people download from the brand page: colour tokens in several
// formats, and a zip of everything.

import { describe } from './colour.js';

export const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-') || 'colour';

function uniqueSlugs(colours) {
  const seen = new Map();
  return colours.map((c) => {
    const base = slug(c.name);
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  });
}

// CSS custom properties, ready to paste into a stylesheet.
export function coloursCss(brand) {
  const names = uniqueSlugs(brand.colours);
  const lines = brand.colours.map((c, i) => `  --${names[i]}: ${c.hex};${c.use ? ` /* ${c.use.replace(/\*\//g, '* /')} */` : ''}`);
  return `/* ${brand.name.replace(/\*\//g, '* /')} colours. Made with Swatchbook. */\n:root {\n${lines.join('\n')}\n}\n`;
}

// Design tokens in the W3C Design Tokens format, which Figma plugins and
// Style Dictionary can read.
export function tokensJson(brand) {
  const names = uniqueSlugs(brand.colours);
  const colour = {};
  brand.colours.forEach((c, i) => {
    colour[names[i]] = { $type: 'color', $value: c.hex, ...(c.use ? { $description: c.use } : {}) };
  });
  const font = {};
  for (const t of brand.type) font[slug(t.name)] = { $type: 'fontFamily', $value: [t.name, ...t.fallback.split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean)] };
  return JSON.stringify({ colour, ...(brand.type.length ? { font } : {}) }, null, 2) + '\n';
}

// GIMP and Inkscape palette.
export function gpl(brand) {
  const rows = brand.colours.map((c) => {
    const [r, g, b] = describe(c.hex).rgb;
    return `${String(r).padStart(3)} ${String(g).padStart(3)} ${String(b).padStart(3)}\t${c.name}`;
  });
  return `GIMP Palette\nName: ${brand.name.replace(/\n/g, ' ')}\nColumns: ${Math.min(brand.colours.length, 8)}\n#\n${rows.join('\n')}\n`;
}

// Adobe Swatch Exchange, for Illustrator, Photoshop and InDesign.
export function ase(brand) {
  const blocks = brand.colours.map((c) => {
    const name = c.name.slice(0, 100);
    const nameBuf = Buffer.alloc((name.length + 1) * 2);
    for (let i = 0; i < name.length; i++) nameBuf.writeUInt16BE(name.charCodeAt(i), i * 2);
    const body = Buffer.alloc(2 + nameBuf.length + 4 + 12 + 2);
    let o = 0;
    body.writeUInt16BE(name.length + 1, o); o += 2;
    nameBuf.copy(body, o); o += nameBuf.length;
    body.write('RGB ', o, 'ascii'); o += 4;
    for (const v of describe(c.hex).rgb) { body.writeFloatBE(v / 255, o); o += 4; }
    body.writeUInt16BE(2, o); // normal (not global or spot)
    const head = Buffer.alloc(6);
    head.writeUInt16BE(0x0001, 0);
    head.writeUInt32BE(body.length, 2);
    return Buffer.concat([head, body]);
  });
  const header = Buffer.alloc(12);
  header.write('ASEF', 0, 'ascii');
  header.writeUInt16BE(1, 4);
  header.writeUInt16BE(0, 6);
  header.writeUInt32BE(blocks.length, 8);
  return Buffer.concat([header, ...blocks]);
}

// ---------- Zip (stored, no compression; logos and fonts are compressed already) ----------

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (const b of buf) c = CRC[(c ^ b) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

/** @param {{name: string, data: Buffer|string}[]} entries */
export function zip(entries, date = new Date()) {
  const dosTime = ((date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1)) & 0xFFFF;
  const dosDate = (((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()) & 0xFFFF;
  const locals = [], centrals = [];
  let offset = 0;
  for (const e of entries) {
    const name = Buffer.from(e.name, 'utf8');
    const data = Buffer.isBuffer(e.data) ? e.data : Buffer.from(e.data, 'utf8');
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8); local.writeUInt16LE(dosTime, 10); local.writeUInt16LE(dosDate, 12);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26); local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10); central.writeUInt16LE(dosTime, 12); central.writeUInt16LE(dosDate, 14);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, name, data);
    centrals.push(central, name);
    offset += 30 + name.length + data.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}
