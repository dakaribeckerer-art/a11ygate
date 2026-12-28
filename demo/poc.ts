import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import {
  createBaseline,
  generateEvidenceHtml,
  generateSarifReport,
  runAudit,
  writeBaseline,
} from "../src/index.js";

const ROUTES: Record<string, string> = {
  "/": `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Home</title>
<style>
  body { margin: 0; font-family: sans-serif; }
  .sticky-hdr { position: fixed; top: 0; left: 0; width: 100%; height: 96px; background: #111; color: #fff; z-index: 100; }
  .low-contrast { background: #e5e7eb; color: #d1d5db; border: 0; padding: 12px 20px; }
  main { padding-top: 24px; }
</style>
</head>
<body>
  <header class="sticky-hdr"><nav><a href="/help">Help</a></nav></header>
  <main>
    <h1>Demo Store</h1>
    <img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" data-testid="hero-banner" />
    <button class="low-contrast" data-testid="cta-button">Continue</button>
  </main>
</body>
</html>`,
  "/checkout": `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Checkout</title>
<style>
  body { margin: 0; font-family: sans-serif; }
  .sticky-hdr { position: fixed; top: 0; left: 0; width: 100%; height: 120px; background: #111; color: #fff; z-index: 100; }
  .tiny-icon { width: 16px; height: 16px; padding: 0; border: 0; display: inline-block; }
  .obscured-btn { position: fixed; top: 20px; left: 20px; z-index: 1; width: 140px; height: 40px; }
</style>
</head>
<body>
  <header class="sticky-hdr"><nav><a href="/help">Help</a></nav></header>
  <main>
    <h1>Checkout</h1>
    <button class="tiny-icon" aria-label="Remove item" data-testid="remove-icon">x</button>
    <button class="obscured-btn" data-testid="pay-now">Pay Now</button>
  </main>
</body>
</html>`,
  "/login": `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Login</title></head>
<body>
  <header><nav><a href="/help">Help</a></nav></header>
  <main>
    <h1>Sign in</h1>
    <form>
      <label for="pwd">Password</label>
      <input id="pwd" type="password" onpaste="return false" data-testid="password-input" />
      <button type="submit">Sign In</button>
    </form>
  </main>
</body>
</html>`,
};

export async function runPocDemo(): Promise<void> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "a11ygate-poc-"));
  const server = http.createServer((req, res) => {
    const html = ROUTES[req.url ?? "/"] ?? ROUTES["/"];
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
  });

  try {
    const compDir = path.join(tmpDir, "src", "components");
    fs.mkdirSync(compDir, { recursive: true });
    fs.writeFileSync(
      path.join(compDir, "CheckoutControls.tsx"),
      [
        "export function CheckoutControls() {",
        '  return <><img data-testid="hero-banner" /><button data-testid="cta-button">Continue</button>',
        '    <button data-testid="remove-icon">x</button><button data-testid="pay-now">Pay Now</button></>;',
        "}",
      ].join("\n"),
    );

    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const addr = server.address();
    if (!addr || typeof addr === "string") throw new Error("No server address");
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const t0 = Date.now();
    console.log(`1) a11ygate check --url ${baseUrl} --routes /,/checkout,/login --standard wcag22aa`);
    const report = await runAudit({
      baseUrl,
      routes: ["/", "/checkout", "/login"],
      standard: "wcag22aa",
      workspaceDir: tmpDir,
    });
    const elapsedSec = ((Date.now() - t0) / 1000).toFixed(2);

    console.log(`   Headless Chromium + axe-core + 4 WCAG 2.2 AA rules finished in ${elapsedSec}s`);
    console.log(`   Total violations found: ${report.violations.length}`);
    for (const v of report.violations) {
      const comp = v.component?.filePath
        ? `${v.component.filePath}:${v.component.line ?? 1}`
        : v.component?.testId ?? v.selector;
      console.log(`   [${v.impact.toUpperCase()}] ${v.ruleId} (WCAG ${v.wcagCriterion}) on ${v.route} -> ${comp}`);
    }

    const baselinePath = path.join(tmpDir, "a11y-baseline.json");
    writeBaseline(baselinePath, createBaseline(report.violations, "wcag22aa"));
    const secondRun = await runAudit({
      baseUrl,
      routes: ["/", "/checkout", "/login"],
      standard: "wcag22aa",
      workspaceDir: tmpDir,
      baselinePath,
    });
    console.log(
      `\n2) Baseline Diff-Gate (a11y-baseline.json): new=${secondRun.diff?.newViolations.length ?? 0}, ` +
        `existing=${secondRun.diff?.existingViolations.length ?? 0}, fixed=${secondRun.diff?.fixedEntries.length ?? 0}`,
    );

    const html = generateEvidenceHtml(report);
    const sarif = generateSarifReport(report);
    const sarifResults = (sarif as { runs: Array<{ results: unknown[] }> }).runs[0]?.results.length ?? 0;
    console.log(
      `3) Evidence Pack generated: HTML (${html.length} bytes, ~${report.automatedCoveragePercent}% automated caveat + manual checklist) & SARIF 2.1.0 (${sarifResults} results)`,
    );
  } finally {
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}
