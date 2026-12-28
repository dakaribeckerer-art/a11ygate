import type { A11yStandard, A11yViolation, AuditRunReport } from "./types";

export const AUTOMATED_COVERAGE_DISCLAIMER = {
  automatedCoveragePercent: 57,
  automatedCriteriaCount: 16,
  totalCriteriaCount: 50,
} as const;

export const MANUAL_WCAG22_CHECKLIST: ReadonlyArray<{
  criterion: string;
  en301549: string;
  title: string;
  verificationMethod: string;
}> = [
  {
    criterion: "1.2.1", en301549: "9.1.2.1", title: "Prerecorded audio-only and video-only",
    verificationMethod: "Compare transcripts or equivalent alternatives with the original content, including relevant sounds and visual details.",
  },
  {
    criterion: "1.2.2", en301549: "9.1.2.2", title: "Prerecorded captions",
    verificationMethod: "Play prerecorded media and verify caption accuracy, timing, speaker identification, and meaningful sounds.",
  },
  {
    criterion: "1.2.4", en301549: "9.1.2.4", title: "Live captions",
    verificationMethod: "Join live media and confirm that captions convey the spoken content and relevant sounds in time to follow along.",
  },
  {
    criterion: "2.1.1", en301549: "9.2.1.1", title: "Keyboard navigation",
    verificationMethod: "With the mouse set aside, complete representative tasks using Tab, Shift+Tab, Enter, Space, and arrow keys as appropriate.",
  },
  {
    criterion: "2.1.2", en301549: "9.2.1.2", title: "No keyboard trap",
    verificationMethod: "Enter and leave widgets and dialogs using the keyboard. Verify that custom exit commands are explained.",
  },
  {
    criterion: "2.4.3", en301549: "9.2.4.3", title: "Focus order",
    verificationMethod: "Tab through each route and interactive state. Verify that the order preserves meaning and focus returns appropriately when a dialog closes.",
  },
  {
    criterion: "2.4.7", en301549: "9.2.4.7", title: "Visible focus",
    verificationMethod: "Verify that a visible indicator identifies the focused control as you navigate by keyboard.",
  },
  {
    criterion: "2.4.11", en301549: "9.2.4.11", title: "Focus not obscured (minimum)",
    verificationMethod: "At representative viewport sizes, open overlays and confirm that author-created content never fully hides the focused control.",
  },
  {
    criterion: "3.3.2", en301549: "9.3.3.2", title: "Labels and instructions",
    verificationMethod: "Use forms to verify that labels, required fields, and input formats are clear before entering data.",
  },
  {
    criterion: "3.3.8", en301549: "9.3.3.8", title: "Accessible authentication (minimum)",
    verificationMethod: "Complete sign-in and recovery with a password manager and pasted codes. Check for an allowed alternative or assistance wherever authentication requires a cognitive test.",
  },
  {
    criterion: "4.1.2", en301549: "9.4.1.2", title: "Screen-reader control announcements",
    verificationMethod: "Use a screen reader with a supported browser and verify that each control announces its name, role, value, and state as it changes.",
  },
  {
    criterion: "4.1.3", en301549: "9.4.1.3", title: "Screen-reader status announcements",
    verificationMethod: "Trigger status updates such as form feedback or search results and verify that the screen reader announces them without moving focus.",
  },
];

const standards: Record<A11yStandard, string> = {
  wcag21aa: "WCAG 2.1 AA",
  wcag22aa: "WCAG 2.2 AA",
  en301549: "EN 301 549",
};

const coverage = AUTOMATED_COVERAGE_DISCLAIMER;
const coverageCaveat = `Automated checks cover ${coverage.automatedCriteriaCount} of ${coverage.totalCriteriaCount} WCAG 2.2 criteria tracked by a11ygate. axe-core reports finding ~${coverage.automatedCoveragePercent}% of WCAG issues on average. The remaining criteria and checks require manual verification.`;

function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function sourceLine(component: A11yViolation["component"]): number | undefined {
  const line = component?.line;
  return line !== undefined && Number.isSafeInteger(line) && line > 0 ? line : undefined;
}

function componentReference(component: A11yViolation["component"]): string | undefined {
  const line = sourceLine(component);
  const path = component?.filePath && (line ? `${component.filePath}:${line}` : component.filePath);
  const testId = component?.testId && `testId ${component.testId}`;
  return [path, testId].filter(Boolean).join(" · ") || component?.componentName;
}

export function generateEvidenceHtml(report: AuditRunReport): string {
  const date = escapeHtml(report.timestampUtc);
  const standard = escapeHtml(standards[report.standard]);
  const routeList = report.routes.map((route) => `<li><code>${escapeHtml(route)}</code></li>`).join("\n");
  const badge = (status: "NEW" | "EXISTING" | "FIXED") =>
    `<span class="badge ${status.toLowerCase()}">${status}</span>`;
  const newFingerprints = new Set(report.diff?.newViolations.map(({ fingerprint }) => fingerprint));
  const existingFingerprints = new Set(report.diff?.existingViolations.map(({ fingerprint }) => fingerprint));
  const violationRows = report.violations.map((violation) => {
    const { fingerprint, ruleId, wcagCriterion, en301549Clause, impact, route, selector, htmlSnippet, message } = violation;
    let status = "—";
    if (newFingerprints.has(fingerprint)) status = badge("NEW");
    else if (existingFingerprints.has(fingerprint)) status = badge("EXISTING");
    return `<tr>
  <td>${status}</td>
  <td>${escapeHtml(ruleId)}<br>WCAG ${escapeHtml(wcagCriterion)} · EN ${escapeHtml(en301549Clause)}</td>
  <td><code>${escapeHtml(route)}</code><br><code>${escapeHtml(selector)}</code></td>
  <td><code>${escapeHtml(componentReference(violation.component) ?? "—")}</code></td>
  <td>${escapeHtml(impact)} · ${escapeHtml(message)}<pre><code>${escapeHtml(htmlSnippet)}</code></pre></td>
</tr>`;
  });
  const fixedRows = report.diff?.fixedEntries.map(({ ruleId, wcagCriterion, route, selector }) => `<tr>
  <td>${badge("FIXED")}</td>
  <td>${escapeHtml(ruleId)}<br>WCAG ${escapeHtml(wcagCriterion)}</td>
  <td><code>${escapeHtml(route)}</code><br><code>${escapeHtml(selector)}</code></td>
  <td>—</td>
  <td>Previously recorded finding absent from this audit.</td>
</tr>`) ?? [];
  const rows = [...violationRows, ...fixedRows].join("\n");
  const checklist = MANUAL_WCAG22_CHECKLIST.map(({ criterion, en301549, title, verificationMethod }) => `<li>
  <label><input type="checkbox"> <strong>${escapeHtml(title)}</strong> (WCAG ${escapeHtml(criterion)} · EN ${escapeHtml(en301549)})</label>
  <div>${escapeHtml(verificationMethod)}</div>
</li>`).join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>a11ygate Evidence Pack</title>
<style>
  body { margin: 2rem auto; padding: 0 1rem; max-width: 76rem; font: 1rem/1.5 system-ui, sans-serif; color: #17212b; }
  dt { font-weight: 700; }
  dd { margin: 0 0 .5rem; overflow-wrap: anywhere; }
  .table { overflow-x: auto; }
  table { border-collapse: collapse; width: 100%; }
  th, td { padding: .5rem; border: 1px solid #6c7782; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
  pre { margin: .25rem 0 0; white-space: pre-wrap; }
  .badge { display: inline-block; padding: .1rem .35rem; border: 1px solid; border-radius: .25rem; font-weight: 700; }
  .new { color: #99252b; }
  .existing { color: #624800; }
  .fixed { color: #17613c; }
  .checklist { list-style: none; padding: 0; }
  .checklist li { margin-block: .75rem; break-inside: avoid; }
  @media print {
    body { margin: 0; padding: 0; max-width: none; font-size: 10pt; color: black; }
    .table { overflow: visible; }
    tr { break-inside: avoid; }
    .badge { color: black; }
  }
</style>
</head>
<body>
<main>
<h1>a11ygate Evidence Pack</h1>
<dl>
  <dt>Tool version</dt><dd>${escapeHtml(report.toolVersion)}</dd>
  <dt>Audit date (UTC)</dt><dd><time datetime="${date}">${date}</time></dd>
  <dt>Standards reference</dt><dd>WCAG 2.2 AA / EN 301 549</dd>
  <dt>Audit standard</dt><dd>${standard}</dd>
  <dt>Base URL</dt><dd>${escapeHtml(report.baseUrl)}</dd>
</dl>
<h2>Routes audited</h2>
${routeList ? `<ul>\n${routeList}\n</ul>` : "<p>No audited routes recorded.</p>"}
<p>${coverageCaveat}</p>
<h2>Automated findings</h2>
${report.diff ? "" : "<p>Baseline comparison unavailable.</p>"}
${rows ? `<div class="table" role="region" aria-label="Automated findings table" tabindex="0">
<table>
<thead><tr><th scope="col">Baseline</th><th scope="col">Rule and criteria</th><th scope="col">Route and selector</th><th scope="col">Component</th><th scope="col">Finding</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
</div>` : "<p>No automated violations reported.</p>"}
<h2>Manual keyboard and screen-reader verification checklist</h2>
<p>Verify the applicable criteria on the audited routes and record the browser, assistive technology, and outcome for each check. Continue manual review for any applicable criteria outside this checklist.</p>
<ul class="checklist">
${checklist}
</ul>
</main>
</body>
</html>`;
}

function markdownText(value: string): string {
  return escapeHtml(value.replace(/\s+/g, " ").trim()).replace(/[\\`*_{}\[\]()!|]/g, "\\$&");
}

export function generateVpatEn301549Markdown(report: AuditRunReport, productName: string): string {
  const criteria = new Map<string, { clause: string; findings: number; method?: string }>();
  for (const { wcagCriterion, en301549Clause } of report.violations) {
    const result = criteria.get(wcagCriterion);
    if (result) result.findings++;
    else criteria.set(wcagCriterion, { clause: en301549Clause, findings: 1 });
  }
  for (const { criterion, en301549, title, verificationMethod } of MANUAL_WCAG22_CHECKLIST) {
    const result = criteria.get(criterion) ?? { clause: en301549, findings: 0 };
    result.method = `${title}. ${verificationMethod}`;
    criteria.set(criterion, result);
  }
  const rows = [...criteria].sort(([left], [right]) => left.localeCompare(right, "en", { numeric: true }))
    .map(([criterion, { clause, findings, method }]) => {
      const result = findings ? `Automated fail (${findings} reported)` : "No automated failures recorded";
      const remarks = method ?? "Verify this criterion on the applicable routes and record the outcome.";
      return `| ${markdownText(clause)} | ${markdownText(criterion)} | ${result} | Manual review required | ${markdownText(remarks)} |`;
    });
  let auditOutcome = "No audited routes or automated violations recorded.";
  if (report.violations.length) auditOutcome = `Automated fail (${report.violations.length} violations reported).`;
  else if (report.routes.length) auditOutcome = "Automated pass (no violations reported on the audited routes).";
  const routes = report.routes.map(markdownText).join(", ");

  return [
    "# VPAT 2.5 / EN 301 549 V4.1.1",
    "",
    "## Draft Accessibility Conformance Report",
    "",
    `- **Product** — ${markdownText(productName)}`,
    `- **Evaluation date (UTC)** — ${markdownText(report.timestampUtc)}`,
    `- **Evaluation method** — a11ygate ${markdownText(report.toolVersion)} using the ${standards[report.standard]} profile`,
    `- **Audited routes** — ${routes || "None recorded"}`,
    `- **Automated audit outcome** — ${auditOutcome}`,
    "",
    coverageCaveat,
    "",
    "## Chapter 9 — Web",
    "",
    "Complete the manual review for each applicable criterion and enter a VPAT conformance level. Review applicable clauses outside this table before publishing.",
    "",
    "| EN 301 549 clause | WCAG criterion | Automated result | Conformance level | Remarks and explanations |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
    "",
  ].join("\n");
}

function artifactUri(filePath: string): string {
  const path = filePath.replaceAll("\\", "/");
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  if (/^[A-Za-z]:\//.test(path)) return `file:///${path.slice(0, 2)}${encoded.slice(4)}`;
  if (path.startsWith("//")) return `file:${encoded}`;
  if (path.startsWith("/")) return `file://${encoded}`;
  return encoded;
}

function sarifLevel(impact: A11yViolation["impact"]): "error" | "warning" {
  return impact === "critical" || impact === "serious" ? "error" : "warning";
}

export function generateSarifReport(report: AuditRunReport): Record<string, unknown> {
  const ruleIndexes = new Map<string, number>();
  const rules = [];
  const results = [];
  for (const violation of report.violations) {
    const { ruleId, wcagCriterion, en301549Clause, impact, fingerprint, message, helpUrl, route, selector, component } = violation;
    const level = sarifLevel(impact);
    let ruleIndex = ruleIndexes.get(ruleId);
    if (ruleIndex === undefined) {
      ruleIndex = rules.length;
      ruleIndexes.set(ruleId, ruleIndex);
      rules.push({
        id: ruleId,
        shortDescription: { text: ruleId },
        fullDescription: { text: `WCAG ${wcagCriterion} / EN 301 549 ${en301549Clause}` },
        ...(URL.canParse(helpUrl) ? { helpUri: new URL(helpUrl).href } : {}),
        properties: { wcagCriterion, en301549Clause },
      });
    }

    const line = sourceLine(component);
    const locations = component?.filePath ? [{
      physicalLocation: {
        artifactLocation: { uri: artifactUri(component.filePath) },
        ...(line === undefined ? {} : { region: { startLine: line } }),
      },
    }] : undefined;
    results.push({
      ruleId,
      ruleIndex,
      level,
      message: { text: message },
      ...(locations ? { locations } : {}),
      partialFingerprints: { a11ygateFingerprint: fingerprint },
      properties: { route, selector, ...(component?.testId ? { testId: component.testId } : {}) },
    });
  }

  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [{
      tool: { driver: { name: "a11ygate", version: report.toolVersion, rules } },
      results,
    }],
  };
}

export function generatePrCommentMarkdown(report: AuditRunReport): string {
  const lines = ["## a11ygate accessibility audit", ""];
  const { diff } = report;
  const formatLocation = (ruleId: string, route: string, selector: string, component?: string) =>
    `- ${markdownText(ruleId)} · ${markdownText(route)} · ${markdownText(component ?? selector)}`;
  const formatViolation = ({ ruleId, route, selector, component }: A11yViolation) =>
    formatLocation(ruleId, route, selector, componentReference(component));

  if (!diff) {
    lines.push(`**${report.violations.length} findings.** Baseline comparison unavailable.`, "", ...report.violations.map(formatViolation));
    return lines.join("\n").trimEnd();
  }

  const { newViolations, existingViolations, fixedEntries } = diff;
  const outcome = newViolations.length ? "Accessibility gate failed." : "Accessibility gate passed.";
  lines.push(`**${outcome}** New ${newViolations.length} · Existing ${existingViolations.length} · Fixed ${fixedEntries.length}`);
  const groups = [
    { title: "New", findings: newViolations.map(formatViolation) },
    { title: "Existing", findings: existingViolations.map(formatViolation) },
    { title: "Fixed", findings: fixedEntries.map(({ ruleId, route, selector }) => formatLocation(ruleId, route, selector)) },
  ];
  for (const { title, findings } of groups) {
    if (findings.length) lines.push("", `### ${title}`, "", ...findings);
  }
  return lines.join("\n");
}
