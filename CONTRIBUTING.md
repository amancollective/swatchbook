# Contributing to Swatchbook

Thanks for helping. Swatchbook turns one settings file into a brand page. Changes that keep it simple for designers who don't code are the easiest to accept.

## Before you start

- **Bugs:** open an issue with the "Something's broken" form. Say what you did, what you expected and what you saw.
- **Ideas:** open an issue with the "Idea" form before writing code, so we can agree on the shape first.
- **Small fixes** (typos, docs, a clear bug) can go straight to a pull request.

## Working on the code

You need [Node.js](https://nodejs.org) 22 or newer. There's nothing to install.

```bash
npm run dev     # build and preview at http://localhost:4321, rebuilding as you save
npm test        # run the tests
npm run build   # build into dist/
```

How it fits together:

| Path | What it does |
| --- | --- |
| `src/validate.js` | Checks `brand.json` and fills in defaults. Errors are plain sentences. |
| `src/colour.js` | Colour maths: HEX, RGB, HSL, CMYK estimates and contrast ratios. |
| `src/render.js` | Turns checked settings into the brand page. |
| `src/exports.js` | Makes the downloads: CSS, design tokens, Adobe and GIMP palettes, and the brand kit zip. |
| `src/page/` | The page's own style sheet and the copy-to-clipboard script. |
| `build.mjs` | The build and local preview server. |
| `brand.json` | The example brand you edit to make your own. |
| `examples/` | A made-up example brand, Northwind Canoe Co. |
| `test/` | Tests using Node's built-in test runner. |

## Guidelines

- **No runtime dependencies.** The page must work as plain static files.
- **Safety first.** Every value from settings is escaped, and links go through `safeUrl`. Add a test when you touch either.
- **Accessible by default.** Contrast is checked and shown for every colour pair; the page itself keeps text at 4.5:1 or better.
- **Plain language.** Messages and docs are read by people who aren't developers. Say what to do, not what went wrong inside.
- Add or update tests with your change, and run `npm test` before opening a pull request.

## Pull requests

Keep each one to a single change, describe what someone would see before and after, and add a screenshot for anything visual.

By contributing, you agree that your contribution is licensed under the [MIT licence](LICENSE).

## Be kind

Assume good intent, keep feedback about the work, and help newcomers. Harassment of any kind isn't welcome here.
