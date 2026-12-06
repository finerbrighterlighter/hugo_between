<p align="center">
  <img src="docs/duck-between.svg" width="160" alt="The duck mascot cut down the middle: the left half in colour, the right half in grey">
</p>

<h1 align="center">hugo_between</h1>

<p align="center">The old htunteza.com: one page, two voices.<br>
  Now at archive.htunteza.com, to retire in the coming weeks.</p>

<p align="center">
  <a href="https://gohugo.io/"><img src="https://img.shields.io/badge/hugo-0.168%20extended-FF4088?logo=hugo&logoColor=white" alt="Hugo 0.168 extended"></a>
  <a href="wrangler.jsonc"><img src="https://img.shields.io/badge/hosting-Cloudflare%20Workers-F38020?logo=cloudflare&logoColor=white" alt="Hosting: Cloudflare Workers"></a>
  <img src="https://img.shields.io/badge/languages-English%20%C2%B7%20Burmese-5b5f66" alt="Languages: English and Burmese">
  <img src="https://img.shields.io/badge/a11y-WCAG%202.1%20AA-1b1d20" alt="Accessibility: WCAG 2.1 AA, checked by the QC gate">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-CC%20BY%204.0-1b1d20" alt="Licence: CC BY 4.0"></a>
  <a href="https://archive.htunteza.com"><img src="https://img.shields.io/badge/archive-archive.htunteza.com-8a5a0c" alt="Archive: archive.htunteza.com"></a>
  <img src="https://img.shields.io/badge/status-retiring-5b5f66" alt="Status: retiring">
  <a href="https://github.com/finerbrighterlighter/hugo_between/commits"><img src="https://img.shields.io/github/last-commit/finerbrighterlighter/hugo_between" alt="Last commit"></a>
</p>

This repository holds the personal website of Htun Teza. The 2026 rebuild is an editorial page with two voices (`docs/design.md`). The site uses Hugo 0.168 with no theme. `build.sh` pins the Hugo version. Hugo's own pipes do all the asset work, so there is no other build step. Cloudflare Workers static assets serve the site (`wrangler.jsonc`).

Use [docs/operations.md](docs/operations.md) for tasks. It tells you how to:

- add a post or a paper,
- put an institution mark on a work,
- gate a document,
- add an external script,
- read a QC failure,
- push this repository to GitHub for the first time.

## Quick start

```bash
cp .env.example .env            # API keys for the live panels (optional)
dotenv run -- hugo server -w    # http://localhost:1313
hugo --gc --minify              # production build into public/
conda run -n hugo python scripts/build_cv.py   # regenerate the CV PDF/Markdown

npm ci                          # QC tooling (puppeteer, axe-core, pa11y; pinned in package.json)
npm run qc                      # the whole gate: see below
npm run qc:static               # the fast subset: hugo:check, build, links
npm run qc -- --only=a11y,links # or --skip=, --bail
CHROME_PATH=/usr/bin/chromium npm run qc      # use a system Chrome instead of puppeteer's bundled one
```

## QC gate

`npm run qc` runs nine steps in this order. It starts and stops the servers that the browser steps need.

| Step | What the step checks |
|---|---|
| `hugo:check` | The Hugo on `PATH` is the extended 0.168.0 that `build.sh` pins |
| `build` | `hugo --gc --minify` |
| `links` | No internal link is broken, in either language |
| `a11y` | axe-core, WCAG 2.1 AA: desktop and phone, light and dark, both languages, balloon open, no reflow at 320 px. The step blocks third-party requests, so the live APIs do not affect it |
| `csp` | The production CSP does not block the site's own scripts |
| `smoke` | Page behaviour: theme, cache, filters, cite panel, PIN gate, maths |
| `filters` | Works filtering and URL state, desktop and phone |
| `balloon` | Mobile navigation, keyboard traversal, focus return |
| `audit` | Layout at phone widths, palette and theme persistence |

The runner continues after a failed step, so one run shows all the problems. The runner also:

- gets its own ports,
- records the server output,
- restarts a server that stops during the run,
- stops a step that takes too long.

Thus a failure comes from the site, not from the runner.

| Workflow or command | When | What it does |
|---|---|---|
| CI (`.github/workflows/qc.yml`) | Every push | Runs `npm run qc` |
| `npm run extlinks` | Weekly workflow | Checks the external links and the live APIs. It only reports and never fails the build |
| `npm run marks:check` | By hand | Measures how accurately the site renders the institution marks. Its result is the evidence for their PNG output |

## Accessibility checks

`npm run a11y` fails only on axe violations. It shows the *incomplete* axe results in a separate list. Axe cannot read the background behind SVG text or a pseudo element. pa11y reports those cases as errors, so the gate does not use pa11y. To see the pa11y output, run `npm run a11y:pa11y`. `scripts/a11y.js` lists each intentional exemption, with the reason for it.

## Accepted risks

Two parts of the site look like access control, but they are not:

| Item | Fact |
|---|---|
| Simkl token | The token is public |
| PIN gate on the transcripts | The gate only discourages a visitor; it does not protect the files |

Both are intentional. `docs/accepted-risks.md` records them. Read that file before you put sensitive content behind either one. Each gated document must have `accepted_public_disclosure: true` in `data/protected_documents.yml`. If one does not, the build fails.

## Institution marks

The university marks on the work pages are third-party trademarks. The site licence in the footer does not include them. Each entry in `data/institutions.yml` must record its `source` and its `rights`. If one does not, the build fails.

## Layout

The previous site and this site use the same content, data and static files.

| Path | Content | Shared with the previous site |
|---|---|---|
| `content/`, `data/`, `i18n/` | Pages, data files, translations | Yes |
| `static/general`, `static/docs` | Static files | Yes |
| `layouts/` | Templates | No |
| `assets/css/main.css` | Styles | No |
| `static/js/` | Browser modules (`docs/js-modules.md`) | No |

## Open item

The history holds 268 MB of binary files. `docs/asset-policy.md` records the decision about them, which is still open.
