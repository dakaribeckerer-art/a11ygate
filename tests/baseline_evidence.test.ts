import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createBaseline, diffAgainstBaseline, readBaseline, writeBaseline } from "../src/baseline";
import {
  AUTOMATED_COVERAGE_DISCLAIMER,
  MANUAL_WCAG22_CHECKLIST,
  generateEvidenceHtml,
  generatePrCommentMarkdown,
  generateSarifReport,
  generateVpatEn301549Markdown,
} from "../src/evidence";
import { computeViolationFingerprint } from "../src/fingerprint";
import type { A11yViolation, AuditRunReport } from "../src/types";

function violation(overrides: Partial<A11yViolation> = {}): A11yViolation {
  const finding = {
    ruleId: "wcag22-target-size",
    source: "wcag22-custom",
    wcagCriterion: "2.5.8",
    en301549Clause: "9.2.5.8",
    impact: "moderate",
    route: "/checkout",
    selector: "#pay",
    htmlSnippet: '<button id="pay">Pay</button>',
    message: "Tap target is too small.",
    helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html",
    component: { componentName: "Pay", filePath: "src/Pay.tsx", line: 42, testId: "pay", matchedBy: "sourcemap" },
    ...overrides,
  } satisfies Omit<A11yViolation, "fingerprint">;
  return {
    fingerprint: computeViolationFingerprint(finding.ruleId, finding.route, finding.selector),
    ...finding,
  };
}

const existing = violation();
const fixed = violation({ route: "/login", selector: "#forgot" });
const regression = violation({
  ruleId: "wcag22-focus-not-obscured", wcagCriterion: "2.4.11", en301549Clause: "9.2.4.11",
  selector: "#submit", impact: "serious", message: "A sticky footer obscures keyboard focus.",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html",
  component: { testId: "submit", matchedBy: "data-testid" },
});

function auditReport(violations = [regression, existing]): AuditRunReport {
  return {
    ...AUTOMATED_COVERAGE_DISCLAIMER,
    toolVersion: "0.1.0",
    timestampUtc: "2026-12-28T07:20:00.000Z",
    standard: "wcag22aa",
    baseUrl: "https://example.test",
    routes: ["/checkout", "/login"],
    violations,
    diff: diffAgainstBaseline(violations, createBaseline([existing, fixed], "wcag22aa")),
  };
}

describe("accessibility baseline", () => {
  it("creates a versioned baseline with one entry per fingerprint and round-trips the file", () => {
    const baseline = createBaseline([existing, existing], "en301549");
    expect(baseline).toEqual({
      schemaVersion: "1.0",
      standard: "en301549",
      generatedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/),
      entries: [{
        fingerprint: existing.fingerprint,
        ruleId: existing.ruleId,
        route: existing.route,
        selector: existing.selector,
        wcagCriterion: existing.wcagCriterion,
        recordedAt: baseline.generatedAt,
      }],
    });

    const directory = mkdtempSync(join(process.cwd(), ".a11y-baseline-test-"));
    const filePath = join(directory, "a11y-baseline.json");
    try {
      writeBaseline(filePath, baseline);
      expect(readBaseline(filePath)).toEqual(baseline);
      const empty = createBaseline([], "wcag22aa");
      writeBaseline(filePath, empty);
      expect(readBaseline(filePath)).toEqual(empty);
      writeFileSync(filePath, '{"schemaVersion":"1.0","entries":[]}');
      expect(() => readBaseline(filePath)).toThrow("Invalid accessibility baseline");
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("blocks only new findings and matches legacy findings by fingerprint", () => {
    const baseline = createBaseline([existing, fixed], "wcag22aa");
    baseline.generatedAt = "2024-01-01T00:00:00.000Z";
    for (const entry of baseline.entries) entry.recordedAt = baseline.generatedAt;
    const changed = { ...existing, impact: "serious", message: "Updated detail." } satisfies A11yViolation;

    const passing = diffAgainstBaseline([changed], baseline);
    expect(passing.newViolations.length > 0).toBe(false);
    expect(passing.existingViolations).toEqual([changed]);
    expect(passing.fixedEntries).toEqual([baseline.entries[1]]);

    const failing = diffAgainstBaseline([changed, regression], baseline);
    expect(failing.newViolations.length > 0).toBe(true);
    expect(failing.newViolations).toEqual([regression]);
    expect(failing.existingViolations).toEqual([changed]);
    expect(failing.fixedEntries).toEqual(passing.fixedEntries);
  });
});

describe("audit evidence", () => {
  it("generates a dated, printable Evidence Pack with escaped findings and manual checks", () => {
    const script = '<script>alert("injected")</script>';
    const injected = violation({ htmlSnippet: script, message: `Check ${script} & retry` });
    const html = generateEvidenceHtml(auditReport([regression, injected]));

    expect(AUTOMATED_COVERAGE_DISCLAIMER).toEqual({
      automatedCoveragePercent: 57, automatedCriteriaCount: 16, totalCriteriaCount: 50,
    });
    expect(html).toContain("0.1.0");
    expect(html).toContain('<time datetime="2026-12-28T07:20:00.000Z">');
    expect(html).toContain("WCAG 2.2 AA / EN 301 549");
    expect(html).toContain("<li><code>/checkout</code></li>");
    expect(html).toContain("16 of 50 WCAG 2.2 criteria");
    expect(html).toContain("~57% of WCAG issues on average");
    expect(html).toContain("remaining criteria and checks require manual verification");
    expect(html).toContain("Manual keyboard and screen-reader verification checklist");
    expect(html).toContain("@media print");
    expect(html).toContain('type="checkbox"');
    for (const { title, verificationMethod } of MANUAL_WCAG22_CHECKLIST) {
      expect(html).toContain(title);
      expect(html).toContain(verificationMethod);
    }
    for (const status of ["NEW", "EXISTING", "FIXED"]) expect(html).toContain(`>${status}</span>`);
    expect(html).toContain("src/Pay.tsx:42");
    expect(html).toContain("testId submit");
    expect(html).toContain("&lt;script&gt;alert(&quot;injected&quot;)&lt;/script&gt;");
    expect(html).toContain("&amp; retry");
    expect(html).not.toMatch(/<script\b/i);
  });

  it("serializes the SARIF 2.1.0 envelope, deduplicated rules, locations, and fingerprints", () => {
    const other = violation({
      selector: "#other",
      component: { filePath: "src/Checkout #1.tsx", line: 0, matchedBy: "data-component" },
    });
    const sarif: unknown = JSON.parse(JSON.stringify(generateSarifReport(auditReport([existing, other, regression]))));
    expect(sarif).toMatchObject({
      $schema: "https://json.schemastore.org/sarif-2.1.0.json",
      version: "2.1.0",
      runs: [{
        tool: {
          driver: {
            name: "a11ygate", version: "0.1.0",
            rules: [
              { id: existing.ruleId, helpUri: existing.helpUrl, properties: { wcagCriterion: "2.5.8", en301549Clause: "9.2.5.8" } },
              { id: regression.ruleId, helpUri: regression.helpUrl },
            ],
          },
        },
        results: [
          {
            ruleId: existing.ruleId, ruleIndex: 0, level: "warning", message: { text: existing.message },
            locations: [{ physicalLocation: { artifactLocation: { uri: "src/Pay.tsx" }, region: { startLine: 42 } } }],
            partialFingerprints: { a11ygateFingerprint: existing.fingerprint },
          },
          {
            ruleId: existing.ruleId, ruleIndex: 0,
            locations: [{ physicalLocation: { artifactLocation: { uri: "src/Checkout%20%231.tsx" } } }],
            partialFingerprints: { a11ygateFingerprint: other.fingerprint },
          },
          {
            ruleId: regression.ruleId, ruleIndex: 1, level: "error", message: { text: regression.message },
            properties: { route: "/checkout", selector: "#submit", testId: "submit" },
            partialFingerprints: { a11ygateFingerprint: regression.fingerprint },
          },
        ],
      }],
    });
  });

  it("creates a VPAT draft with mapped failures and outstanding manual review", () => {
    const draft = generateVpatEn301549Markdown(auditReport(), "Checkout <Suite>");
    expect(draft).toContain("# VPAT 2.5 / EN 301 549 V4.1.1");
    expect(draft).toContain("Checkout &lt;Suite&gt;");
    expect(draft).toContain("Automated fail (2 violations reported)");
    expect(draft).toContain("| 9.2.5.8 | 2.5.8 | Automated fail (1 reported) | Manual review required |");
    expect(draft).toContain("| 9.2.4.11 | 2.4.11 | Automated fail (1 reported) | Manual review required |");
    expect(draft).toContain("| 9.2.1.1 | 2.1.1 | No automated failures recorded | Manual review required |");
    expect(draft).toContain("Screen-reader status announcements");

    const clean = generateVpatEn301549Markdown(auditReport([]), "Checkout");
    expect(clean).toContain("Automated pass (no violations reported on the audited routes)");
    expect(clean).toContain("Manual review required");
    expect(clean).not.toContain("Automated fail (");
  });

  it("summarizes the PR gate and gives locations for each baseline category", () => {
    const comment = generatePrCommentMarkdown(auditReport());
    expect(comment).toContain("Accessibility gate failed.");
    expect(comment).toContain("New 1 · Existing 1 · Fixed 1");
    expect(comment).toContain("### New\n\n- wcag22-focus-not-obscured · /checkout · testId submit");
    expect(comment).toContain("### Existing\n\n- wcag22-target-size · /checkout · src/Pay.tsx:42");
    expect(comment).toContain("### Fixed\n\n- wcag22-target-size · /login · #forgot");

    const passing = generatePrCommentMarkdown(auditReport([existing]));
    expect(passing).toContain("Accessibility gate passed.");
    expect(passing).toContain("New 0 · Existing 1 · Fixed 1");
    expect(generatePrCommentMarkdown({ ...auditReport(), diff: undefined })).toContain("Baseline comparison unavailable.");
  });
});
