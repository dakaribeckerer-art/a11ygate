import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runCli } from "../src/cli";
import { resolveChromiumExecutablePath, runAudit } from "../src/index";

describe("real headless Chromium E2E and standalone Node 24 bundle proof", () => {
  let server: http.Server;
  let baseUrl = "";
  let tempRoot = "";

  beforeAll(async () => {
    tempRoot = mkdtempSync(join(tmpdir(), "a11ygate-real-e2e-"));
    server = http.createServer((req, res) => {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      if (req.url === "/login") {
        res.end(`<!doctype html><html lang="en"><head><title>Sign in</title>
          <style>
            input, a { min-height: 28px; min-width: 48px; display: inline-block; padding: 6px; }
            #cookie-wall { position: fixed; top: 0; left: 0; right: 0; height: 90px; background: #111; color: #fff; z-index: 9999; }
            #signin-btn { position: fixed; top: 12px; left: 12px; width: 96px; height: 32px; }
          </style></head><body>
          <div id="cookie-wall">Consent Overlay</div>
          <main><h1>Account Login</h1>
            <label for="pw">Password</label>
            <input id="pw" type="password" autocomplete="off" onpaste="event.preventDefault()">
            <button id="signin-btn">Sign in</button>
            <footer>
              <a id="contact-link" href="/contact">Contact</a>
              <a id="help-link" href="/help">Help</a>
            </footer>
          </main></body></html>`);
        return;
      }
      res.end(`<!doctype html><html lang="en"><head><title>Storefront</title>
        <style>
          a { min-height: 28px; min-width: 48px; display: inline-block; padding: 6px; }
          #tiny-btn { width: 16px; height: 16px; padding: 0; border: 0; }
        </style></head><body>
        <main><h1>Demo Storefront</h1>
          <img data-testid="hero-banner" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">
          <button id="tiny-btn" aria-label="Quick info">i</button>
          <footer>
            <a id="help-link" href="/help">Help</a>
            <a id="contact-link" href="/contact">Contact</a>
          </footer>
        </main></body></html>`);
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise<void>((r) => server.close(() => r()));
    if (tempRoot) rmSync(tempRoot, { recursive: true, force: true });
  });

  it("audits a live HTTP app with real headless Chromium, maps JSX sources, and avoids duplicate target-size inflation", async () => {
    const chromiumPath = resolveChromiumExecutablePath();
    expect(chromiumPath).toBeTruthy();

    const ws = join(tempRoot, "app");
    mkdirSync(join(ws, "src/components"), { recursive: true });
    writeFileSync(
      join(ws, "src/components/HeroBanner.tsx"),
      'export function HeroBanner() {\n  return <img data-testid="hero-banner" src="/banner.png" />;\n}\n',
    );

    const report = await runAudit({
      baseUrl,
      routes: ["/", "/login"],
      standard: "wcag22aa",
      workspaceDir: ws,
      timeoutMs: 15_000,
    });

    const rulePairs = report.violations.map((v) => `${v.route}:${v.ruleId}`);
    expect(rulePairs).toContain("/:image-alt");
    expect(rulePairs).toContain("/:wcag22-target-size");
    expect(rulePairs).toContain("/login:wcag22-focus-not-obscured");
    expect(rulePairs).toContain("/login:wcag22-accessible-auth");
    expect(rulePairs).toContain("/login:wcag22-consistent-help");
    // Must NOT emit duplicate axe-core `target-size` alongside `wcag22-target-size`
    expect(report.violations.filter((v) => v.ruleId === "target-size")).toHaveLength(0);

    const heroFinding = report.violations.find((v) => v.ruleId === "image-alt");
    expect(heroFinding?.component?.filePath).toBe("src/components/HeroBanner.tsx");

    // Verify full CLI baseline diff gate + Evidence HTML / SARIF / VPAT outputs
    const htmlOut = join(ws, "evidence.html");
    const sarifOut = join(ws, "a11y.sarif");
    const vpatOut = join(ws, "vpat.md");
    expect(await runCli(["check", "--url", baseUrl, "--routes", "/,/login", "--workspace", ws, "--baseline", "a11y-baseline.json"])).toBe(1);
    expect(await runCli(["check", "--url", baseUrl, "--routes", "/,/login", "--workspace", ws, "--update-baseline"])).toBe(0);
    expect(await runCli([
      "check", "--url", baseUrl, "--routes", "/,/login", "--workspace", ws,
      "--baseline", "a11y-baseline.json", "--html", htmlOut, "--sarif", sarifOut, "--vpat", vpatOut,
    ])).toBe(0);

    expect(JSON.parse(readFileSync(sarifOut, "utf8")).runs[0].results.length).toBeGreaterThanOrEqual(5);
    expect(readFileSync(vpatOut, "utf8")).toContain("9.2.4.11");
    expect(readFileSync(htmlOut, "utf8")).toContain("src/components/HeroBanner.tsx");
  }, 30_000);

  it("executes dist/cli.js standalone without node_modules for --help and --static-only", () => {
    const repoRoot = resolve(import.meta.dirname, "..");
    const isolated = join(tempRoot, "isolated-action");
    mkdirSync(isolated, { recursive: true });
    cpSync(join(repoRoot, "dist"), join(isolated, "dist"), { recursive: true });
    writeFileSync(join(isolated, "package.json"), '{"type":"module"}\n');
    writeFileSync(join(isolated, "Bad.tsx"), 'export const Bad = () => <img src="/x.png" />;\n');

    const helpOut = execFileSync("node", [join(isolated, "dist/cli.js"), "--help"], {
      cwd: isolated,
      encoding: "utf8",
      timeout: 8_000,
    });
    expect(helpOut).toContain("a11ygate");

    let exitCode = 0;
    try {
      execFileSync("node", [join(isolated, "dist/cli.js"), "check", "--static-only", "--workspace", isolated], {
        cwd: isolated,
        encoding: "utf8",
        timeout: 8_000,
      });
    } catch (err) {
      exitCode = (err as { status?: number }).status ?? 1;
    }
    expect(exitCode).toBe(1);
  });
});
