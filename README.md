<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/swatchbook-logo-on-dark.svg">
    <img src="assets/brand/swatchbook-logo.svg" alt="Swatchbook" width="300">
  </picture>
</p>

<p align="center"><b>Hand over brands that stay on brand.</b><br>Turn one settings file into a brand page with logos, colours, type and downloads, ready to share with one link.</p>

<p align="center">
  <a href="https://amancollective.github.io/swatchbook/"><b>See an example</b></a> ·
  <a href="#make-your-own">Make your own</a> ·
  <a href="#the-settings-file">The settings file</a> ·
  <a href="#other-ways-to-publish">Other ways to publish</a>
</p>

## What it does

Brand guidelines usually end up as a PDF nobody can find, with logos people copy out of old slides. Swatchbook gives every brand one web page that's always current: the logos to download, the colours with codes you can copy, the fonts, the tone of voice and the rules. When something changes, you change one file and the page updates.

- **Logos, ready to download.** Each logo shows on the background it's meant for, with every file you list.
- **Colours you can copy.** Tap a HEX, RGB or HSL value to copy it. CMYK and Pantone show when you add them.
- **Contrast checked for you.** A table shows which colour pairs are readable for text, using the WCAG ratings (AAA, AA, AA Large).
- **Type, with real samples.** Include font files and the page shows them, or link to where people can get the font.
- **Voice and rules.** A short "do" and "don't" list and any rules about clear space, photos or co-branding.
- **Downloads made for you:** a brand kit zip with every logo, font and file, plus colours as CSS, design tokens, Adobe swatches (`.ase`) and a GIMP or Inkscape palette.
- **Nothing to run.** The result is plain files you can host anywhere, free on GitHub Pages. It prints cleanly too.

The [example page](https://amancollective.github.io/swatchbook/) is Swatchbook's own brand. There's also a made-up one in [examples/northwind](examples/northwind/brand.json).

## Make your own

You need a free GitHub account. You don't need to install anything.

1. Press **Use this template** at the top of this page, then **Create a new repository**. Give it a name, like `acme-brand`.
2. In your new repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Upload your logos and any font files: open a folder such as `assets`, press **Add file > Upload files**, and drop them in.
4. Open `brand.json`, press the pencil icon, and change the name, colours, logo files and the rest to your brand's. The next section explains each part.
5. Press **Commit changes**. A minute later your page is live at `https://your-name.github.io/acme-brand/`. You'll find the link under **Settings > Pages**.

Every time you change `brand.json` or a file, the page rebuilds by itself. If something in the file isn't right, the **Actions** tab shows a red cross, and opening it shows a plain list of what to fix.

The page is public on GitHub Pages, and the repository needs to be public for it to publish. To keep a brand page private, see Netlify below.

## The settings file

`brand.json` is a plain text file. Only `name` and at least one colour are needed; leave out any part you don't use and it won't show.

```json
{
  "name": "Acme",
  "tagline": "Tools that last.",
  "intro": "Everything you need to use the Acme brand.",
  "colours": [
    { "name": "Acme Blue", "hex": "#1A73E8", "use": "Buttons and links.", "group": "Main", "cmyk": [86, 50, 0, 0], "pantone": "2727 C" },
    { "name": "Ink", "hex": "#121212", "use": "Text." }
  ],
  "logos": [
    { "name": "Main logo", "use": "On white or light backgrounds.", "background": "#FFFFFF",
      "files": [{ "label": "SVG", "path": "assets/acme-logo.svg" }, { "label": "PNG", "path": "assets/acme-logo.png" }] }
  ],
  "type": [
    { "name": "Inter", "role": "Everything", "weights": [400, 700], "sample": "Tools that last.",
      "files": ["assets/fonts/inter.woff2"], "fallback": "Arial, sans-serif", "licence": "SIL Open Font Licence" }
  ],
  "voice": { "summary": "Friendly and direct.", "do": ["Use short sentences."], "dont": ["Use jargon."] },
  "rules": [{ "title": "Clear space", "text": "Leave the height of the A clear around the logo." }],
  "downloads": [{ "label": "Slide template", "path": "assets/acme-slides.pptx", "note": "For pitches." }],
  "contact": { "name": "the Acme design team", "email": "design@acme.example" }
}
```

| Part | What it's for |
| --- | --- |
| `name`, `tagline`, `intro` | The heading and the first lines of the page. |
| `colours` | Each colour's `name` and `hex` code. Add `use` to say what it's for, `group` to put colours under headings like "Main" and "Neutrals", and `cmyk` or `pantone` for print. |
| `logos` | Each logo version, with the `background` it's shown on and its `files`. The first file is shown on the page. |
| `type` | Each font: its `role`, the `weights` you use and a `sample` line. Add `files` to include the font, or `link` to point to where people get it. |
| `voice` | A `summary` of how the brand sounds, and `do` and `dont` lists. |
| `rules` | Any other rules, each with a `title` and `text`. |
| `downloads` | Extra files (with `path`) or links to files kept elsewhere (with `url`), like a slide template or photo library. |
| `contact` | Who to ask, with an `email` or `url`. |
| `theme` | The page's own `background`, `text` and `accent` colours. By default the page is white with dark text, and the accent is your first colour. |
| `updated` | The date shown as "last updated". By default, the day the page was built. |

File paths are relative to `brand.json`, like `assets/logo.svg`. Web addresses must start with `https://`, and emails with `mailto:` or just go in `email`.

Only include fonts you're allowed to share. Many paid fonts can't be put on a public page; use `link` for those instead.

## Other ways to publish

### Netlify

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/amancollective/swatchbook)

Netlify copies this project into your GitHub account, builds it and gives it a web address. On its paid plans, Netlify can also put a password on the page.

### Any web host

Build the page on your computer (below), then upload everything in the `dist` folder.

### On your own computer

You need [Node.js](https://nodejs.org) 22 or newer. Nothing else gets installed.

```bash
git clone https://github.com/amancollective/swatchbook.git my-brand
cd my-brand
npm run dev
```

Open http://localhost:4321. The page rebuilds every time you save `brand.json` or a file. `npm run build` writes the finished page into `dist`. To build another settings file: `node build.mjs --config path/to/brand.json --out site`.

## Questions

**Can I have several brands?** Make one repository per brand from this template. An agency can keep one for each client and send them the link.

**Does it work for a client who doesn't use GitHub?** Yes. They only need the page's link. Whoever looks after the brand edits `brand.json` on GitHub's website.

**Are the CMYK values exact?** No. If you leave `cmyk` out, the page shows an estimate and says so. Add the values from your printer or brand book for exact ones.

**Is it free?** Yes. Swatchbook is open source, with no ads and no paid version.

## Want help?

Swatchbook is made by **Aman Dudeja**. If you'd like help setting up brand pages for your clients, or a brand built from scratch, get in touch at **[amandudeja.com](https://amandudeja.com)**.

## Licence

Swatchbook is released under the [MIT licence](LICENSE). It's a template, so you'll copy it, change it and often hand the result to a client; MIT lets you do all of that with no strings beyond keeping the licence notice in the code. Your own brand files and settings are yours.

The fonts that ship with Swatchbook are under the SIL Open Font Licence (see [assets/fonts](assets/fonts)). The Swatchbook name and logo identify this project; see [docs/brand.md](docs/brand.md) for how to use them.

## Contributing

Bug reports, ideas and fixes are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).
