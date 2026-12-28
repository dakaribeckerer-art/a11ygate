# A11yGate

[![CI](https://github.com/dakaribeckerer-art/a11ygate/actions/workflows/ci.yml/badge.svg)](https://github.com/dakaribeckerer-art/a11ygate/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Code-Level WCAG 2.2 AA / EAA (EN 301 549 V4.1.1) Accessibility CI Gate for React & Next.js — Playwright + `axe-core` + 4 Custom WCAG 2.2 Evaluators, Baseline Diff-Gate, SARIF 2.1.0, and Honest Evidence Pack.**

![A11yGate Demo](assets/demo.gif)

## Key Features

- **Playwright + `axe-core` + 4 Custom WCAG 2.2 AA Checks** (synchronized with EN 301 549 V4.1.1):
  - `wcag22-target-size` (2.5.8 Target Size Minimum ≥ 24×24 CSS px)
  - `wcag22-focus-not-obscured` (2.4.11 Focus Not Obscured behind sticky/fixed headers)
  - `wcag22-consistent-help` (3.2.6 Consistent Help order across routes)
  - `wcag22-accessible-auth` (3.3.8 Accessible Authentication — detects paste-blocking & cognitive-only barriers)
- **React / Next.js Component Source Mapping:** Resolves DOM selectors via sourcemap hints, `data-component`, and workspace `data-testid` index to exact `src/components/Foo.tsx:line`.
- **CI Baseline Diff-Gate (`a11y-baseline.json`):** PRs fail **only** on *new* accessibility regressions without paralyzing legacy codebases.
- **Evidence Pack & Standards Exports:**
  - Dated static HTML report with explicit coverage disclosure (~57% / 16 of 50 WCAG 2.2 criteria automated) + printable manual keyboard & screen-reader verification checklist
  - VPAT 2.5 / EN 301 549 V4.1.1 Markdown conformance draft
  - SARIF 2.1.0 for GitHub Code Scanning + Node 24 GitHub Action (`action.yml`)

## Quickstart

```bash
npm install
npm run build

# Run headless Chromium + axe-core + 4 WCAG 2.2 AA checks
node dist/cli.js check \
  --url http://localhost:3000 \
  --routes /,/checkout,/login \
  --standard wcag22aa \
  --workspace . \
  --baseline a11y-baseline.json \
  --html a11y-evidence.html \
  --sarif a11y.sarif \
  --vpat vpat-en301549.md
```

## License

MIT
