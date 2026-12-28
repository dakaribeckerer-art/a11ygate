import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runAction } from "../src/action";
import { runCli } from "../src/cli";
import { PlaywrightAuditDriver, readBaseline, runAudit, type RouteAuditDriver, type RouteAuditSnapshot } from "../src/index";

const baseUrl = "http://localhost:3000";
const routes = ["/", "/checkout", "/login"];
const standard = "wcag22aa";
const checkoutButton = '<button data-testid="checkout-button">Pay now</button>';
const componentFile = "src/components/CheckoutButton.tsx";
const iconButton = '<button id="order-info" aria-label="Order information"></button>';
const loginButton = '<button id="sign-in">Sign in</button>';

const pocDriver: RouteAuditDriver = {
  async auditRoute({ route }) {
    const snapshot: RouteAuditSnapshot = {
      axeViolations: [],
      targets: [],
      focusSamples: [],
      helpSnapshot: { route, helpControls: [] },
      authControls: [],
    };
    switch (route) {
      case "/":
        snapshot.axeViolations.push({
          id: "image-alt", impact: "critical", tags: ["wcag2a", "wcag111"],
          help: "Images must have alternate text", helpUrl: "https://dequeuniversity.com/rules/axe/image-alt",
          nodes: [{ target: ["#hero"], html: '<img id="hero" src="/hero.png">' }],
        });
        break;
      case "/checkout":
        snapshot.axeViolations.push({
          id: "color-contrast", impact: "serious", tags: ["wcag2aa", "wcag143", "EN-9.1.4.3"],
          help: "Elements must meet minimum color contrast ratio thresholds",
          helpUrl: "https://dequeuniversity.com/rules/axe/color-contrast",
          nodes: [{
            target: ['[data-testid="checkout-button"]'], html: checkoutButton,
            failureSummary: "Element has insufficient color contrast of 1.8:1.",
          }],
        });
        snapshot.targets.push({
          selector: "#order-info", tagName: "button", html: iconButton, width: 16, height: 16,
        });
        break;
      case "/login":
        snapshot.focusSamples.push({
          selector: "#sign-in", html: loginButton,
          elementRect: { top: 24, bottom: 56, left: 32, right: 128 },
          obscuringRects: [{ selector: "#sticky-header", top: 0, bottom: 64, left: 0, right: 1200 }],
        });
        snapshot.authControls.push({
          selector: "#password", html: '<input id="password" type="password" autocomplete="current-password">',
          type: "password", blocksPaste: false, hasAutocomplete: true, hasCognitiveTestOnly: false,
        });
        break;
    }
    return snapshot;
  },
};

let workspace: string;

beforeEach(() => {
  workspace = mkdtempSync(join(process.cwd(), ".a11ygate-runner-test-"));
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  rmSync(workspace, { recursive: true, force: true });
});

function writeCheckoutComponent(): void {
  mkdirSync(join(workspace, "src/components"), { recursive: true });
  writeFileSync(join(workspace, componentFile), [
    "export default function CheckoutButton() {",
    `  return (${checkoutButton});`,
    "}",
  ].join("\n"));
}

describe("browser audit and CLI", () => {
  it("reports all four PoC findings, updates the baseline, and writes the evidence outputs", async () => {
    writeCheckoutComponent();
    const auditRoute = vi.fn(pocDriver.auditRoute);
    const close = vi.fn(async () => {});
    const report = await runAudit({
      baseUrl, routes, standard, workspaceDir: workspace, driver: { auditRoute, close }, timeoutMs: 2000,
    });
    expect(auditRoute.mock.calls.map(([request]) => request)).toEqual(
      routes.map((route) => ({ baseUrl, route, standard, timeoutMs: 2000 })),
    );
    expect(close).toHaveBeenCalledOnce();
    expect(report.diff).toBeUndefined();
    expect(report.violations.map(({ route, ruleId, source, wcagCriterion, en301549Clause }) =>
      [route, ruleId, source, wcagCriterion, en301549Clause])).toEqual([
      ["/", "image-alt", "axe-core", "1.1.1", "9.1.1.1"],
      ["/checkout", "color-contrast", "axe-core", "1.4.3", "9.1.4.3"],
      ["/checkout", "wcag22-target-size", "wcag22-custom", "2.5.8", "9.2.5.8"],
      ["/login", "wcag22-focus-not-obscured", "wcag22-custom", "2.4.11", "9.2.4.11"],
    ]);
    expect(report.violations.find(({ ruleId }) => ruleId === "color-contrast")?.component).toEqual({
      componentName: "CheckoutButton", filePath: componentFile, line: 2, testId: "checkout-button", matchedBy: "sourcemap",
    });
    expect(new Set(report.violations.map(({ fingerprint }) => fingerprint)).size).toBe(4);

    vi.spyOn(PlaywrightAuditDriver.prototype, "auditRoute").mockImplementation(pocDriver.auditRoute);
    const argv = ["check", "--url", baseUrl, "--routes", routes.join(","), "--standard", standard,
      "--workspace", workspace, "--baseline", "a11y-baseline.json"];
    expect(await runCli(argv)).toBe(1);
    expect(await runCli([...argv, "--update-baseline"])).toBe(0);
    expect(readBaseline(join(workspace, "a11y-baseline.json")).entries).toHaveLength(4);

    const html = join(workspace, "report.html");
    const sarif = join(workspace, "a11y.sarif");
    const vpat = join(workspace, "vpat.md");
    expect(await runCli([...argv, "--html", html, "--sarif", sarif, "--vpat", vpat])).toBe(0);
    expect(console.log).toHaveBeenLastCalledWith(expect.stringContaining("New 0 · Existing 4 · Fixed 0"));
    const compared = await runAudit({
      baseUrl, routes, standard, workspaceDir: workspace, baselinePath: "a11y-baseline.json", driver: pocDriver,
    });
    expect(compared.diff).toEqual({ newViolations: [], existingViolations: report.violations, fixedEntries: [] });
    const evidence = readFileSync(html, "utf8");
    expect(evidence).toContain("a11ygate Evidence Pack");
    expect(evidence).toContain("Manual keyboard and screen-reader verification checklist");
    expect(evidence).toContain(`${componentFile}:2`);
    const sarifReport = JSON.parse(readFileSync(sarif, "utf8"));
    expect(sarifReport.version).toBe("2.1.0");
    expect(sarifReport.runs[0].results).toHaveLength(4);
    expect(sarifReport.runs[0].results).toContainEqual(expect.objectContaining({
      ruleId: "color-contrast",
      locations: [{ physicalLocation: { artifactLocation: { uri: componentFile }, region: { startLine: 2 } } }],
    }));
    const vpatReport = readFileSync(vpat, "utf8");
    expect(vpatReport).toContain("VPAT 2.5 / EN 301 549");
    expect(vpatReport).toContain("| 9.2.5.8 | 2.5.8 | Automated fail (1 reported) |");
  });

  it("compares help controls across routes, reports auth barriers, and honors the selected standard", async () => {
    const driver: RouteAuditDriver = {
      async auditRoute(request) {
        const snapshot = await pocDriver.auditRoute(request);
        const labels = request.route === "/" ? ["Help", "Contact"] : ["Contact", "Help"];
        snapshot.helpSnapshot.helpControls = labels.map((label, orderIndex) => ({
          label, selector: `#${label.toLowerCase()}`, orderIndex,
        }));
        if (request.route === "/login") {
          snapshot.authControls[0]!.blocksPaste = true;
          snapshot.authControls[0]!.hasAutocomplete = false;
        }
        return snapshot;
      },
    };
    const report = await runAudit({ baseUrl, routes: ["/", "/login"], standard, driver });
    expect(report.violations).toEqual(expect.arrayContaining([
      expect.objectContaining({ ruleId: "wcag22-consistent-help", route: "/login", selector: "#contact" }),
      expect.objectContaining({ ruleId: "wcag22-accessible-auth", route: "/login", selector: "#password" }),
    ]));
    const wcag21 = await runAudit({ baseUrl, routes: ["/", "/login"], standard: "wcag21aa", driver });
    expect(wcag21.violations.map(({ ruleId }) => ruleId)).toEqual(["image-alt"]);
  });

  it("returns 1 on JSX violations and 0 on clean JSX without launching Chromium", async () => {
    const browser = vi.spyOn(PlaywrightAuditDriver.prototype, "auditRoute");
    const sourceFile = join(workspace, "App.jsx");
    const argv = ["check", "--static-only", "--workspace", workspace, "--standard", standard];
    writeFileSync(sourceFile, 'export default function App() { return <img src="/hero.png" />; }');
    expect(await runCli(argv)).toBe(1);
    expect(console.log).toHaveBeenLastCalledWith(expect.stringContaining("image-alt"));
    writeFileSync(sourceFile, 'export default function App() { return <img src="/hero.png" alt="Storefront" />; }');
    expect(await runCli(argv)).toBe(0);
    expect(browser).not.toHaveBeenCalled();
  });
});

describe("GitHub Action", () => {
  it("uses the Node 24 JavaScript entrypoint and declares the inputs", () => {
    // The manifest uses flow-style YAML 1.2 in its JSON-compatible form.
    const manifest = JSON.parse(readFileSync(new URL("../action.yml", import.meta.url), "utf8"));
    expect(manifest.runs).toEqual({ using: "node24", main: "dist/action.js" });
    expect(Object.keys(manifest.inputs)).toEqual(["url", "routes", "standard", "baseline", "html_out", "sarif_out"]);
    expect(manifest.inputs.url.required).toBe(true);
  });

  it("writes the step summary and reports while failing only on new violations", async () => {
    writeCheckoutComponent();
    vi.spyOn(PlaywrightAuditDriver.prototype, "auditRoute").mockImplementation(pocDriver.auditRoute);
    const env = {
      INPUT_URL: baseUrl, INPUT_ROUTES: routes.join(","), INPUT_STANDARD: standard,
      INPUT_BASELINE: "a11y-baseline.json", GITHUB_WORKSPACE: workspace,
      INPUT_HTML_OUT: join(workspace, "action.html"), INPUT_SARIF_OUT: join(workspace, "action.sarif"),
      GITHUB_STEP_SUMMARY: join(workspace, "step-summary.md"),
    };
    writeFileSync(env.GITHUB_STEP_SUMMARY, "# CI summary\n");
    expect(await runAction(env)).toBe(1);
    expect(await runCli(["check", "--url", baseUrl, "--routes", routes.join(","),
      "--workspace", workspace, "--update-baseline"])).toBe(0);
    expect(await runAction(env)).toBe(0);
    const summary = readFileSync(env.GITHUB_STEP_SUMMARY, "utf8");
    expect(summary).toMatch(/^# CI summary\n/);
    expect(summary).toContain("4 findings");
    expect(summary).toContain("New 0 · Existing 4 · Fixed 0");
    expect(readFileSync(env.INPUT_HTML_OUT, "utf8")).toContain("a11ygate Evidence Pack");
    expect(JSON.parse(readFileSync(env.INPUT_SARIF_OUT, "utf8")).version).toBe("2.1.0");
  });
});
