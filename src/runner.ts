import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { AxeBuilder as AxeBuilderType } from "@axe-core/playwright";
import type { NodeResult, Result } from "axe-core";
import type { Browser } from "playwright-core";
import { version } from "../package.json";
import { diffAgainstBaseline, readBaseline } from "./baseline";
import { resolveComponentSource, scanWorkspaceComponentIndex } from "./component_mapper";
import { AUTOMATED_COVERAGE_DISCLAIMER } from "./evidence";
import { computeViolationFingerprint } from "./fingerprint";
import type {
  A11yStandard,
  A11yViolation,
  AuditRunReport,
  AuthControlSample,
  FocusObscuredSample,
  RouteHelpSnapshot,
  TargetBox,
} from "./types";
import {
  evaluateAccessibleAuth,
  evaluateConsistentHelp,
  evaluateFocusNotObscured,
  evaluateTargetSize,
} from "./wcag22_rules";

type AxeViolation = Pick<Result, "id" | "impact" | "tags" | "help" | "helpUrl"> & {
  nodes: Array<Pick<NodeResult, "target" | "html" | "impact" | "failureSummary">>;
};

export interface RouteAuditRequest {
  baseUrl: string;
  route: string;
  standard: A11yStandard;
  timeoutMs?: number;
}

export interface RouteAuditSnapshot {
  axeViolations: AxeViolation[];
  targets: TargetBox[];
  focusSamples: FocusObscuredSample[];
  helpSnapshot: RouteHelpSnapshot;
  authControls: AuthControlSample[];
}

export interface RouteAuditDriver {
  auditRoute(request: RouteAuditRequest): Promise<RouteAuditSnapshot>;
  close?(): Promise<void>;
}

export interface AuditOptions extends Omit<RouteAuditRequest, "route"> {
  routes: string[];
  workspaceDir?: string;
  baselinePath?: string;
  driver?: RouteAuditDriver;
}

const wcag21Tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

function isMissing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException | undefined)?.code === "ENOENT";
}

export function resolveChromiumExecutablePath(): string | undefined {
  const override = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  if (override) return override;

  const cache = join(homedir(), ".cache", "ms-playwright");
  if (statSync(cache, { throwIfNoEntry: false })?.isDirectory()) {
    const revisions = readdirSync(cache);
    const newestFirst = (left: string, right: string) => right.localeCompare(left, "en", { numeric: true });

    for (const [prefix, directory, executable] of [
      [/^chromium-\d+$/, /^chrome-linux/, "chrome"],
      [/^chromium_headless_shell-\d+$/, /^chrome-linux/, "headless_shell"],
      [/^chromium_headless_shell-\d+$/, /^chrome-headless-shell-linux/, "chrome-headless-shell"],
    ] as const) {
      for (const revision of revisions.filter((entry) => prefix.test(entry)).sort(newestFirst)) {
        const location = join(cache, revision);
        if (!statSync(location, { throwIfNoEntry: false })?.isDirectory()) continue;
        for (const entry of readdirSync(location).filter((name) => directory.test(name)).sort(newestFirst)) {
          const path = join(location, entry, executable);
          if (statSync(path, { throwIfNoEntry: false })?.isFile()) return path;
        }
      }
    }
  }

  for (const sysCandidate of [
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/snap/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
  ]) {
    if (statSync(sysCandidate, { throwIfNoEntry: false })?.isFile()) return sysCandidate;
  }
  return undefined;
}

// Playwright serializes this function and runs it inside the page.
function collectPage(route: string) {
  const interactiveSelector = [
    "a[href]", "area[href]", "button", "input:not([type=hidden])", "select", "textarea",
    "summary", "[contenteditable]:not([contenteditable=false])", "[tabindex]",
    "[role~=button]", "[role~=link]", "[role~=checkbox]", "[role~=radio]", "[role~=switch]",
    "[role~=tab]", "[role~=menuitem]", "[role~=option]", "[role~=slider]", "[role~=combobox]",
  ].join(", ");

  function selectorFor(element: Element): string {
    const tag = CSS.escape(element.localName);
    for (const name of ["data-testid", "id", "data-component"]) {
      const value = element.getAttribute(name);
      if (!value) continue;
      const selector = name === "id" ? `#${CSS.escape(value)}` : `[${name}="${CSS.escape(value)}"]`;
      if (document.querySelectorAll(selector).length === 1) return selector;
    }
    const parent = element.parentElement;
    if (!parent) return tag;
    const siblings = Array.from(parent.children).filter((sibling) => sibling.localName === element.localName);
    const segment = siblings.length > 1 ? `${tag}:nth-of-type(${siblings.indexOf(element) + 1})` : tag;
    return `${selectorFor(parent)} > ${segment}`;
  }

  function elementDetails(element: Element) {
    return {
      selector: selectorFor(element),
      html: element.outerHTML.slice(0, 2000),
      testId: element.getAttribute("data-testid") ?? undefined,
      componentAttr: element.closest("[data-component]")?.getAttribute("data-component") ?? undefined,
    };
  }

  function visible(element: Element): boolean {
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0
      && element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  }

  function isInlineTextLink(element: Element): boolean {
    return element.matches("a[href], [role~=link]") && Boolean(element.textContent?.trim())
      && getComputedStyle(element).display === "inline"
      && Array.from(element.parentElement?.childNodes ?? []).some((sibling) => {
        if (sibling === element || !sibling.textContent?.trim()) return false;
        return sibling.nodeType === Node.TEXT_NODE
          || (sibling instanceof Element && !sibling.matches(interactiveSelector)
            && getComputedStyle(sibling).display === "inline");
      });
  }

  function collectFocus(): FocusObscuredSample | undefined {
    const focused = document.activeElement;
    if (!focused || focused === document.body || focused === document.documentElement || !visible(focused)) return;
    const { top, bottom, left, right } = focused.getBoundingClientRect();
    const elementRect = { top, bottom, left, right };
    const obscuringRects: FocusObscuredSample["obscuringRects"] = [];

    for (const overlay of document.querySelectorAll("*")) {
      if (overlay.contains(focused) || focused.contains(overlay)) continue;
      const { position } = getComputedStyle(overlay);
      if ((position !== "fixed" && position !== "sticky") || !visible(overlay)) continue;
      const bounds = overlay.getBoundingClientRect();
      const overlap = {
        top: Math.max(top, bounds.top, 0),
        bottom: Math.min(bottom, bounds.bottom, innerHeight),
        left: Math.max(left, bounds.left, 0),
        right: Math.min(right, bounds.right, innerWidth),
      };
      if (overlap.top >= overlap.bottom || overlap.left >= overlap.right) continue;
      const hit = document.elementFromPoint(
        (overlap.left + overlap.right) / 2,
        (overlap.top + overlap.bottom) / 2,
      );
      if (hit && overlay.contains(hit)) obscuringRects.push({ selector: selectorFor(overlay), ...overlap });
    }
    return { ...elementDetails(focused), elementRect, obscuringRects };
  }

  const controls = Array.from(document.querySelectorAll(interactiveSelector)).filter((element) =>
    !element.matches(":disabled") && !element.closest("[inert], [aria-disabled=true]") && visible(element));
  const targets: TargetBox[] = controls.filter((element) =>
    !element.matches("a:not([href]):not([role]), [tabindex]:not([role]):not(button, input, select, textarea, a, summary, [contenteditable])"))
    .map((element) => {
      const { width, height } = element.getBoundingClientRect();
      return {
        ...elementDetails(element), tagName: element.localName, width, height, isInlineTextLink: isInlineTextLink(element),
      };
    });

  const helpControls: RouteHelpSnapshot["helpControls"] = [];
  for (const [orderIndex, element] of controls.entries()) {
    const label = (element.getAttribute("aria-label") || element.textContent?.trim()
      || element.getAttribute("title") || element.getAttribute("value") || "").trim();
    if (/\b(help|support|contact|faq|chat)\b/i.test(label)
      || element.matches('a[href^="mailto:"], a[href^="tel:"]')) {
      helpControls.push({ label, selector: selectorFor(element), orderIndex });
    }
  }

  function collectAuth(): AuthControlSample[] {
    const samples: AuthControlSample[] = [];
    for (const element of controls) {
      const autocomplete = element.getAttribute("autocomplete")?.trim().toLowerCase().split(/\s+/) ?? [];
      const isAuthInput = element instanceof HTMLInputElement && (
        element.type === "password"
        || autocomplete.some((token) => /^(username|current-password|new-password|one-time-code)$/.test(token))
        || (/^(text|email|tel)$/.test(element.type) && Boolean(element.form?.querySelector("input[type=password]")))
      );
      const hasCognitiveTestOnly = element.matches('[data-cognitive-test-only="true"]');
      if (!isAuthInput && !hasCognitiveTestOnly) continue;

      let blocksPaste = false;
      if (isAuthInput) {
        const clipboardData = new DataTransfer();
        clipboardData.setData("text/plain", autocomplete.includes("one-time-code") ? "123456" : "a11ygate");
        blocksPaste = !element.dispatchEvent(new ClipboardEvent("paste", {
          bubbles: true, cancelable: true, composed: true, clipboardData,
        }));
      }
      samples.push({
        ...elementDetails(element),
        type: element instanceof HTMLInputElement ? element.type : element.localName,
        blocksPaste,
        hasAutocomplete: !isAuthInput || (autocomplete.some(Boolean) && !autocomplete.includes("off")),
        hasCognitiveTestOnly,
      });
    }
    return samples;
  }

  const focusableCount = document.querySelectorAll(`${interactiveSelector}, iframe, audio[controls], video[controls]`).length;
  return { targets, helpSnapshot: { route, helpControls }, focusableCount, collectFocus, collectAuth };
}

async function loadPlaywrightRuntime(): Promise<{
  chromium: typeof import("playwright-core")["chromium"];
  AxeBuilder: typeof AxeBuilderType;
}> {
  try {
    const [{ chromium }, { AxeBuilder }] = await Promise.all([
      import("playwright-core"),
      import("@axe-core/playwright"),
    ]);
    return { chromium, AxeBuilder };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException | undefined)?.code;
    const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
    const allowBootstrap = process.env.GITHUB_ACTIONS === "true" || process.env.A11YGATE_AUTO_BOOTSTRAP === "1";
    if (code === "ERR_MODULE_NOT_FOUND" && allowBootstrap && existsSync(join(pkgRoot, "package-lock.json"))) {
      execFileSync("npm", ["ci", "--omit=dev", "--ignore-scripts", "--no-audit", "--no-fund"], {
        cwd: pkgRoot,
        stdio: "pipe",
        timeout: 120_000,
      });
      const pwUrl = pathToFileURL(join(pkgRoot, "node_modules", "playwright-core", "index.mjs")).href;
      const axeUrl = pathToFileURL(join(pkgRoot, "node_modules", "@axe-core", "playwright", "dist", "index.mjs")).href;
      const [{ chromium }, { AxeBuilder }] = await Promise.all([
        import(pwUrl) as Promise<typeof import("playwright-core")>,
        import(axeUrl) as Promise<typeof import("@axe-core/playwright")>,
      ]);
      return { chromium, AxeBuilder };
    }
    throw error;
  }
}

export class PlaywrightAuditDriver implements RouteAuditDriver {
  private browser?: Promise<Browser>;

  async auditRoute({ baseUrl, route, standard, timeoutMs = 30_000 }: RouteAuditRequest): Promise<RouteAuditSnapshot> {
    const { chromium, AxeBuilder } = await loadPlaywrightRuntime();
    this.browser ??= chromium.launch({
      headless: true,
      executablePath: resolveChromiumExecutablePath(),
      args: process.platform === "linux" ? ["--no-sandbox", "--disable-setuid-sandbox"] : undefined,
      timeout: timeoutMs,
    });
    const context = await (await this.browser).newContext();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = new Promise<never>((_, reject) => {
      if (timeoutMs > 0) timer = setTimeout(() => reject(new Error(`Audit of ${route} timed out after ${timeoutMs} ms`)), timeoutMs);
    });

    const audit = async (): Promise<RouteAuditSnapshot> => {
      const page = await context.newPage();
      const url = `${baseUrl.replace(/\/+$/, "")}/${route.replace(/^\/+/, "")}`;
      const response = await page.goto(url, { timeout: timeoutMs });
      if (response && !response.ok()) throw new Error(`Audit of ${route} received HTTP ${response.status()}`);
      const tags = standard === "wcag21aa" ? wcag21Tags : [...wcag21Tags, "wcag22aa"];
      const builder = new AxeBuilder({ page }).withTags(tags);
      if (standard !== "wcag21aa") builder.disableRules(["target-size"]);
      const axe = await builder.analyze();

      const dom = await page.evaluateHandle(collectPage, route);
      const { targets, helpSnapshot, focusableCount } = await page.evaluate(
        ({ targets, helpSnapshot, focusableCount }) => ({ targets, helpSnapshot, focusableCount }), dom);
      const focusSamples: FocusObscuredSample[] = [];
      const seen = new Set<string>();
      for (let index = 0; focusableCount && index <= focusableCount + 1; index++) {
        if (index) await page.keyboard.press("Tab");
        const sample = await page.evaluate(({ collectFocus }) => collectFocus(), dom);
        if (!sample) continue;
        if (seen.has(sample.selector)) break;
        seen.add(sample.selector);
        if (sample.obscuringRects.length) focusSamples.push(sample);
      }
      const authControls = await page.evaluate(({ collectAuth }) => collectAuth(), dom);
      await dom.dispose();
      return { axeViolations: axe.violations, targets, focusSamples, helpSnapshot, authControls };
    };

    try {
      return await Promise.race([audit(), deadline]);
    } finally {
      clearTimeout(timer);
      await context.close();
    }
  }

  async close(): Promise<void> {
    const browser = await this.browser?.catch(() => undefined);
    this.browser = undefined;
    await browser?.close();
  }
}

function normalizeAxeViolations(route: string, violations: AxeViolation[]): A11yViolation[] {
  return violations.flatMap(({ id, impact, tags, help, helpUrl, nodes }) => {
    const wcag = tags.map((tag) => /^wcag(\d)(\d)(\d+)$/.exec(tag)).find(Boolean);
    const en = tags.map((tag) => /^EN-(9\.\d+\.\d+\.\d+)$/.exec(tag)).find(Boolean)?.[1];
    const wcagCriterion = wcag?.slice(1).join(".") ?? en?.slice(2);
    return nodes.map((node) => {
      const selector = node.target.map((part) => Array.isArray(part) ? part.join(" >>> ") : part).join(" >> ");
      return {
        fingerprint: computeViolationFingerprint(id, route, selector),
        ruleId: id,
        source: "axe-core",
        wcagCriterion: wcagCriterion ?? "Unmapped",
        en301549Clause: en ?? (wcagCriterion ? `9.${wcagCriterion}` : "Unmapped"),
        impact: node.impact ?? impact ?? "moderate",
        route,
        selector,
        htmlSnippet: node.html,
        message: node.failureSummary ? `${help}\n${node.failureSummary}` : help,
        helpUrl,
      };
    });
  });
}

export function createAuditReport(
  report: Pick<AuditRunReport, "baseUrl" | "routes" | "standard" | "violations">,
  baselinePath?: string,
): AuditRunReport {
  const result: AuditRunReport = {
    ...report,
    ...AUTOMATED_COVERAGE_DISCLAIMER,
    toolVersion: version,
    timestampUtc: new Date().toISOString(),
  };
  if (baselinePath) {
    try {
      result.diff = diffAgainstBaseline(report.violations, readBaseline(baselinePath));
    } catch (error) {
      if (!isMissing(error)) throw error;
    }
  }
  return result;
}

export function parseStandard(value: string): A11yStandard {
  if (value === "wcag21aa" || value === "wcag22aa" || value === "en301549") return value;
  throw new Error(`Unknown standard "${value}". Choose wcag21aa, wcag22aa, or en301549.`);
}

export function parseRoutes(value: string): string[] {
  const routes = value.split(",").map((route) => route.trim()).filter(Boolean);
  if (!routes.length) throw new Error("Provide at least one route.");
  return [...new Set(routes)];
}

export async function runAudit({
  baseUrl, routes, standard, workspaceDir, baselinePath, driver = new PlaywrightAuditDriver(), timeoutMs,
}: AuditOptions): Promise<AuditRunReport> {
  const snapshots: RouteHelpSnapshot[] = [];
  const findings: A11yViolation[] = [];
  const includeWcag22 = standard !== "wcag21aa";
  try {
    for (const route of routes) {
      const snapshot = await driver.auditRoute({ baseUrl, route, standard, timeoutMs });
      findings.push(...normalizeAxeViolations(route, snapshot.axeViolations));
      if (includeWcag22) {
        snapshots.push(snapshot.helpSnapshot);
        findings.push(...evaluateTargetSize(route, snapshot.targets),
          ...evaluateFocusNotObscured(route, snapshot.focusSamples),
          ...evaluateAccessibleAuth(route, snapshot.authControls));
      }
    }
    if (includeWcag22) findings.push(...evaluateConsistentHelp(snapshots));
  } finally {
    await driver.close?.();
  }

  const sourcemapHints = workspaceDir ? scanWorkspaceComponentIndex(workspaceDir) : undefined;
  const violations = findings.map((violation) => ({
    ...violation,
    component: resolveComponentSource({
      selector: violation.selector,
      htmlSnippet: violation.htmlSnippet,
      testId: violation.component?.testId,
      componentAttr: violation.component?.matchedBy === "data-component" ? violation.component.componentName : undefined,
      sourcemapHints,
    }),
  }));
  return createAuditReport({ baseUrl, routes, standard, violations },
    baselinePath && resolve(workspaceDir ?? process.cwd(), baselinePath));
}
