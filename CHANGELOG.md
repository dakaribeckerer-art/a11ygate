# Changelog

## 0.1.0 — 2026-12-28

- Playwright + `@axe-core/playwright` multi-route headless Chromium runner with 4 custom WCAG 2.2 AA / EN 301 549 V4.1.1 evaluators (`Target Size`, `Focus Not Obscured`, `Consistent Help`, `Accessible Authentication`) plus static JSX/HTML checks.
- React/Next.js component source mapper (`sourcemap`, `data-component`, `data-testid` workspace scanner).
- Deterministic `a11y-baseline.json` diff-gate (`new`, `existing`, `fixed`).
- Dated static HTML Evidence Pack (with honest ~57% / 16-of-50 automated coverage caveat and manual keyboard/screen-reader checklist), VPAT / EN 301 549 Markdown template, SARIF 2.1.0 exporter, CLI, and Node 24 GitHub Action (`action.yml`).
