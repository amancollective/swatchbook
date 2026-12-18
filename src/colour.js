// Colour maths: HEX, RGB, HSL, CMYK estimates and contrast ratios.

// Reads "#1A2B3C", "1a2b3c" or "#abc". Returns "#1A2B3C" or null.
export function normalHex(value) {
  const s = String(value ?? '').trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) return '#' + [...s].map((c) => c + c).join('').toUpperCase();
  if (/^[0-9a-f]{6}$/i.test(s)) return '#' + s.toUpperCase();
  return null;
}

export function hexToRgb(hex) {
  const h = normalHex(hex);
  if (!h) throw new Error(`Not a colour: ${hex}`);
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
}

export const rgbToHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase();

export function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, Math.round(l * 100)];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [Math.round(h * 60) % 360, Math.round(s * 100), Math.round(l * 100)];
}

// A simple estimate. Printers should use the brand's own CMYK values or a
// colour-managed conversion; the page says so.
export function rgbToCmyk([r, g, b]) {
  const k = 1 - Math.max(r, g, b) / 255;
  if (k >= 1) return [0, 0, 0, 100];
  const f = (v) => Math.round(((1 - v / 255 - k) / (1 - k)) * 100);
  return [f(r), f(g), f(b), Math.round(k * 100)];
}

// WCAG 2 relative luminance and contrast ratio.
export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// What a pair is good for, in plain words.
export function rating(ratio) {
  if (ratio >= 7) return { level: 'AAA', use: 'Any text' };
  if (ratio >= 4.5) return { level: 'AA', use: 'Any text' };
  if (ratio >= 3) return { level: 'AA Large', use: 'Large text and icons only' };
  return { level: 'Fail', use: 'Decoration only' };
}

// Black or white, whichever reads better on the colour.
export const textOn = (hex) => (contrast(hex, '#000000') >= contrast(hex, '#FFFFFF') ? '#000000' : '#FFFFFF');

export function describe(hex) {
  const rgb = hexToRgb(hex);
  return { hex: normalHex(hex), rgb, hsl: rgbToHsl(rgb), cmyk: rgbToCmyk(rgb) };
}

// Mixes a colour with white (amount > 0) or black (amount < 0), for tints.
export function mix(hex, amount) {
  const target = amount > 0 ? 255 : 0, t = Math.abs(amount);
  return rgbToHex(hexToRgb(hex).map((v) => v + (target - v) * t));
}
