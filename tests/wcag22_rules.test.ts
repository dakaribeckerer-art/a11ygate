import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { resolveComponentSource, scanWorkspaceComponentIndex } from "../src/component_mapper";
import { computeViolationFingerprint } from "../src/fingerprint";
import type { AuthControlSample, FocusObscuredSample, RouteHelpSnapshot } from "../src/types";
import {
  evaluateAccessibleAuth,
  evaluateConsistentHelp,
  evaluateFocusNotObscured,
  evaluateStaticHtmlAndJsx,
  evaluateTargetSize,
} from "../src/wcag22_rules";

describe("violation fingerprint", () => {
  it("uses a stable, 16-character SHA-256 prefix and distinguishes inputs", () => {
    const fingerprint = computeViolationFingerprint("wcag22-target-size", "/checkout", "#pay");
    expect(fingerprint).toMatch(/^[a-f0-9]{16}$/);
    expect(computeViolationFingerprint("wcag22-target-size", "/checkout", "#pay")).toBe(fingerprint);
    expect(computeViolationFingerprint("wcag22-target-size", "/login", "#pay")).not.toBe(fingerprint);
    expect(computeViolationFingerprint("a", "b|c", "d")).not.toBe(computeViolationFingerprint("a|b", "c", "d"));
  });
});

describe("WCAG 2.2 evaluators", () => {
  it("flags either dimension below 24 CSS pixels and exempts inline text links", () => {
    const button = { tagName: "button", html: '<button aria-label="Close"><svg></svg></button>' };
    const violations = evaluateTargetSize("/checkout", [
      { ...button, selector: "#close", width: 16, height: 16 },
      { ...button, selector: "#narrow", width: 23, height: 32 },
      { ...button, selector: "#short", width: 32, height: 23 },
      { ...button, selector: "#continue", width: 24, height: 24 },
      { tagName: "a", html: '<a href="/help">Help</a>', selector: "#help", width: 20, height: 16, isInlineTextLink: true },
    ]);

    expect(violations.map(({ selector }) => selector)).toEqual(["#close", "#narrow", "#short"]);
    expect(violations[0]).toMatchObject({
      ruleId: "wcag22-target-size", source: "wcag22-custom",
      wcagCriterion: "2.5.8", en301549Clause: "9.2.5.8",
      fingerprint: computeViolationFingerprint("wcag22-target-size", "/checkout", "#close"),
    });
  });

  it("flags at least half the area covered by a sticky header", () => {
    const button: FocusObscuredSample = {
      selector: "#continue",
      html: '<button id="continue">Continue</button>',
      elementRect: { top: 40, bottom: 60, left: 20, right: 60 },
      obscuringRects: [{ selector: "header", top: 0, bottom: 50, left: 0, right: 200 }],
    };
    const clear = { ...button, obscuringRects: [{ ...button.obscuringRects[0]!, bottom: 49 }] };
    const covered = { ...button, obscuringRects: [{ ...button.obscuringRects[0]!, bottom: 70 }] };

    expect(evaluateFocusNotObscured("/checkout", [button])).toMatchObject([{
      selector: "#continue", ruleId: "wcag22-focus-not-obscured",
      wcagCriterion: "2.4.11", en301549Clause: "9.2.4.11",
      message: expect.stringContaining("50%"),
    }]);
    expect(evaluateFocusNotObscured("/checkout", [clear])).toEqual([]);
    expect(evaluateFocusNotObscured("/checkout", [covered])[0]?.message).toContain("100%");
  });

  it("combines separate overlays without double-counting their intersections", () => {
    const first = { selector: "#banner", top: 0, bottom: 20, left: 0, right: 5 };
    const focused: FocusObscuredSample = {
      selector: "#focus", html: "<button>Focus</button>",
      elementRect: { top: 0, bottom: 20, left: 0, right: 20 },
      obscuringRects: [first, { ...first, selector: "#toolbar", left: 4, right: 9 }],
    };
    expect(evaluateFocusNotObscured("/", [focused])).toEqual([]);
    expect(evaluateFocusNotObscured("/", [{
      ...focused, obscuringRects: [first, { ...first, selector: "#toolbar", left: 15, right: 20 }],
    }])).toHaveLength(1);
  });

  it("checks shared help mechanisms in relative order across routes", () => {
    const help = (label: string, selector: string, orderIndex: number) => ({ label, selector, orderIndex });
    const snapshots: RouteHelpSnapshot[] = [
      { route: "/", helpControls: [help("Chat", "#chat", 2), help("Contact", "#contact", 1)] },
      { route: "/checkout", helpControls: [help("Contact", "#email", 6), help("FAQ", "#faq", 7), help("Chat", "#support", 8)] },
      { route: "/login", helpControls: [help("Chat", "#login-chat", 0), help("  CONTACT ", "#login-contact", 3)] },
    ];

    expect(evaluateConsistentHelp(snapshots)).toMatchObject([{
      route: "/login", selector: "#login-chat", ruleId: "wcag22-consistent-help",
      wcagCriterion: "3.2.6", en301549Clause: "9.3.2.6",
    }]);
    expect(snapshots[0]?.helpControls.map(({ label }) => label)).toEqual(["Chat", "Contact"]);
    expect(evaluateConsistentHelp([{ route: "/", helpControls: [] }, ...snapshots.slice(1)])).toHaveLength(1);
    expect(evaluateConsistentHelp([
      { route: "/", helpControls: [help("FAQ", "#faq", 1)] },
      snapshots[0]!,
    ])).toEqual([]);
  });

  it("flags paste blocking, missing autocomplete, and cognitive-test-only controls", () => {
    const control: AuthControlSample = {
      selector: "#password", html: '<input type="password">', type: "password",
      blocksPaste: false, hasAutocomplete: true, hasCognitiveTestOnly: false,
    };
    const violations = evaluateAccessibleAuth("/login", [
      { ...control, blocksPaste: true },
      { ...control, selector: "#username", type: "email", hasAutocomplete: false },
      { ...control, selector: "#challenge", type: "challenge", hasCognitiveTestOnly: true },
      { ...control, selector: "#new-password" },
    ]);

    expect(violations.map(({ selector }) => selector)).toEqual(["#password", "#username", "#challenge"]);
    expect(violations[0]).toMatchObject({
      ruleId: "wcag22-accessible-auth", wcagCriterion: "3.3.8", en301549Clause: "9.3.3.8",
      message: expect.stringContaining("blocks paste"),
    });
    expect(violations[1]?.message).toContain("omits autocomplete");
    expect(violations[2]?.message).toContain("cognitive test");
  });
});

describe("static markup and component sources", () => {
  it("scans a Next.js fixture and resolves source locations from its index", () => {
    const root = mkdtempSync(join(process.cwd(), ".ag1-fixture-"));
    try {
      const directory = join(root, "src", "app");
      mkdirSync(directory, { recursive: true });
      const filePath = "src/app/page.tsx";
      const file = join(root, filePath);
      writeFileSync(file, [
        'const example = \'<img data-testid="string-example" />\';',
        'export default function LoginPage() {',
        '  return <main data-component="LoginPanel">',
        '    {/* <img data-testid="comment-example" /> */}',
        '    <img id="logo" src="/logo.svg" />',
        '    <img src="/decorative.svg" alt="" />',
        '    <button data-testid="close" className="w-4 h-4" aria-label="Close"><svg /></button>',
        '    <button id="wide" className="w-6 h-6" aria-label="Close"><svg /></button>',
        '    <button id="styled" style={{ width: "16px", height: 24 }} aria-label="Open"><Icon /></button>',
        '    <button className="w-4 h-4">{"Open"}</button>',
        '    <input type={"password"} data-testid={"password"}',
        '      onPaste={(event) => { if (event) event.preventDefault(); }} />',
        '    <input type="password" autoComplete="current-password" />',
        '    <input type="password" onPaste={(event) => console.log("event.preventDefault()")} />',
        '  </main>;',
        '}',
      ].join("\n"));
      writeFileSync(join(directory, "Help.jsx"), 'export const Help = () => <aside data-testid="help" />;\n');

      const source = readFileSync(file, "utf8");
      const violations = evaluateStaticHtmlAndJsx(source, filePath, "/login");
      expect(violations.map(({ ruleId, selector, source }) => ({ ruleId, selector, source }))).toEqual([
        { ruleId: "image-alt", selector: "#logo", source: "static-jsx" },
        { ruleId: "wcag22-target-size", selector: '[data-testid="close"]', source: "static-jsx" },
        { ruleId: "wcag22-target-size", selector: "#styled", source: "static-jsx" },
        { ruleId: "wcag22-accessible-auth", selector: '[data-testid="password"]', source: "static-jsx" },
      ]);
      expect(violations[3]?.component).toMatchObject({ componentName: "LoginPanel", filePath, line: 11 });
      expect(evaluateStaticHtmlAndJsx(source, filePath, "/login")).toEqual(violations);

      const index = scanWorkspaceComponentIndex(root);
      expect(index).toEqual({
        help: { componentName: "Help", filePath: "src/app/Help.jsx", line: 1 },
        LoginPanel: { componentName: "LoginPanel", filePath, line: 3 },
        close: { componentName: "LoginPanel", filePath, line: 7 },
        password: { componentName: "LoginPanel", filePath, line: 11 },
      });
      expect(resolveComponentSource({
        selector: '[data-testid="close"]', htmlSnippet: '<button data-testid="close">', sourcemapHints: index,
      })).toEqual({ ...index.close, testId: "close", matchedBy: "sourcemap" });
    } finally {
      rmSync(root, { force: true, recursive: true });
    }
  });

  it("scans HTML with inline CSS and preserves the default route", () => {
    const html = [
      '<!-- <img src="comment.svg"> -->',
      '<script>const sample = "<img src=string.svg>";</script>',
      '<IMG id=logo src="logo.svg">',
      '<img alt="" src="decorative.svg">',
      '<button id="menu" style="width: 16px; height: 24px"><svg><title>Menu</title></svg></button>',
      '<button class="w-4 h-4" style="width: 24px; height: 24px"><svg></svg></button>',
      '<input id="pass" type=password onpaste="event.preventDefault()">',
    ].join("\n");

    expect(evaluateStaticHtmlAndJsx(html, "login.html")).toMatchObject([
      { ruleId: "image-alt", selector: "#logo", route: "login.html", component: { line: 3 } },
      { ruleId: "wcag22-target-size", selector: "#menu", component: { line: 5 } },
      { ruleId: "wcag22-accessible-auth", selector: "#pass", component: { line: 7 } },
    ]);
  });

  it("resolves hints, source attributes, test IDs, and selector fallback in priority order", () => {
    const input = {
      selector: "#save",
      htmlSnippet: '<button data-testid="save" data-component="Form" data-source-file="src/Form.tsx:9">',
    };
    const hint = { componentName: "SaveButton", filePath: "src/SaveButton.tsx", line: 42 };
    expect(resolveComponentSource({ ...input, sourcemapHints: { "#save": hint } }))
      .toEqual({ ...hint, testId: "save", matchedBy: "sourcemap" });
    expect(resolveComponentSource(input)).toEqual({
      componentName: "Form", filePath: "src/Form.tsx", line: 9, testId: "save", matchedBy: "data-component",
    });
    expect(resolveComponentSource({ ...input, htmlSnippet: '<button data-testid="save">' }))
      .toEqual({ testId: "save", matchedBy: "data-testid" });
    expect(resolveComponentSource({ ...input, htmlSnippet: "<button>" }))
      .toEqual({ componentName: "save", matchedBy: "selector" });
  });
});
