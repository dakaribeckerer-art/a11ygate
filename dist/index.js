import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);

// src/baseline.ts
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "fs";
import { dirname, join } from "path";
function createBaseline(violations, standard) {
  const generatedAt = (/* @__PURE__ */ new Date()).toISOString();
  const entries = /* @__PURE__ */ new Map();
  for (const { fingerprint, ruleId, route, selector, wcagCriterion } of violations) {
    if (entries.has(fingerprint)) continue;
    entries.set(fingerprint, { fingerprint, ruleId, route, selector, wcagCriterion, recordedAt: generatedAt });
  }
  return { schemaVersion: "1.0", standard, generatedAt, entries: [...entries.values()] };
}
function isBaselineEntry(value) {
  if (typeof value !== "object" || value === null) return false;
  const entry = value;
  return typeof entry.fingerprint === "string" && entry.fingerprint.length > 0 && typeof entry.ruleId === "string" && typeof entry.route === "string" && typeof entry.selector === "string" && typeof entry.wcagCriterion === "string" && typeof entry.recordedAt === "string";
}
function isBaseline(value) {
  if (typeof value !== "object" || value === null) return false;
  const { schemaVersion, standard, generatedAt, entries } = value;
  return schemaVersion === "1.0" && (standard === "wcag21aa" || standard === "wcag22aa" || standard === "en301549") && typeof generatedAt === "string" && Array.isArray(entries) && entries.every(isBaselineEntry);
}
function readBaseline(filePath) {
  const baseline = JSON.parse(readFileSync(filePath, "utf8"));
  if (!isBaseline(baseline)) {
    throw new Error(`Invalid accessibility baseline at ${filePath}`);
  }
  return baseline;
}
function writeBaseline(filePath, baseline) {
  const directory = mkdtempSync(join(dirname(filePath), ".a11y-baseline-"));
  try {
    const pendingFile = join(directory, "baseline.json");
    writeFileSync(pendingFile, `${JSON.stringify(baseline, null, 2)}
`, "utf8");
    renameSync(pendingFile, filePath);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
function diffAgainstBaseline(violations, baseline) {
  const tracked = new Set(baseline.entries.map(({ fingerprint }) => fingerprint));
  const current = /* @__PURE__ */ new Set();
  const newViolations = [];
  const existingViolations = [];
  for (const violation of violations) {
    current.add(violation.fingerprint);
    const group = tracked.has(violation.fingerprint) ? existingViolations : newViolations;
    group.push(violation);
  }
  const fixedEntries = baseline.entries.filter(({ fingerprint }) => !current.has(fingerprint));
  return { newViolations, existingViolations, fixedEntries };
}

// src/evidence.ts
var AUTOMATED_COVERAGE_DISCLAIMER = {
  automatedCoveragePercent: 57,
  automatedCriteriaCount: 16,
  totalCriteriaCount: 50
};
var MANUAL_WCAG22_CHECKLIST = [
  {
    criterion: "1.2.1",
    en301549: "9.1.2.1",
    title: "Prerecorded audio-only and video-only",
    verificationMethod: "Compare transcripts or equivalent alternatives with the original content, including relevant sounds and visual details."
  },
  {
    criterion: "1.2.2",
    en301549: "9.1.2.2",
    title: "Prerecorded captions",
    verificationMethod: "Play prerecorded media and verify caption accuracy, timing, speaker identification, and meaningful sounds."
  },
  {
    criterion: "1.2.4",
    en301549: "9.1.2.4",
    title: "Live captions",
    verificationMethod: "Join live media and confirm that captions convey the spoken content and relevant sounds in time to follow along."
  },
  {
    criterion: "2.1.1",
    en301549: "9.2.1.1",
    title: "Keyboard navigation",
    verificationMethod: "With the mouse set aside, complete representative tasks using Tab, Shift+Tab, Enter, Space, and arrow keys as appropriate."
  },
  {
    criterion: "2.1.2",
    en301549: "9.2.1.2",
    title: "No keyboard trap",
    verificationMethod: "Enter and leave widgets and dialogs using the keyboard. Verify that custom exit commands are explained."
  },
  {
    criterion: "2.4.3",
    en301549: "9.2.4.3",
    title: "Focus order",
    verificationMethod: "Tab through each route and interactive state. Verify that the order preserves meaning and focus returns appropriately when a dialog closes."
  },
  {
    criterion: "2.4.7",
    en301549: "9.2.4.7",
    title: "Visible focus",
    verificationMethod: "Verify that a visible indicator identifies the focused control as you navigate by keyboard."
  },
  {
    criterion: "2.4.11",
    en301549: "9.2.4.11",
    title: "Focus not obscured (minimum)",
    verificationMethod: "At representative viewport sizes, open overlays and confirm that author-created content never fully hides the focused control."
  },
  {
    criterion: "3.3.2",
    en301549: "9.3.3.2",
    title: "Labels and instructions",
    verificationMethod: "Use forms to verify that labels, required fields, and input formats are clear before entering data."
  },
  {
    criterion: "3.3.8",
    en301549: "9.3.3.8",
    title: "Accessible authentication (minimum)",
    verificationMethod: "Complete sign-in and recovery with a password manager and pasted codes. Check for an allowed alternative or assistance wherever authentication requires a cognitive test."
  },
  {
    criterion: "4.1.2",
    en301549: "9.4.1.2",
    title: "Screen-reader control announcements",
    verificationMethod: "Use a screen reader with a supported browser and verify that each control announces its name, role, value, and state as it changes."
  },
  {
    criterion: "4.1.3",
    en301549: "9.4.1.3",
    title: "Screen-reader status announcements",
    verificationMethod: "Trigger status updates such as form feedback or search results and verify that the screen reader announces them without moving focus."
  }
];
var standards = {
  wcag21aa: "WCAG 2.1 AA",
  wcag22aa: "WCAG 2.2 AA",
  en301549: "EN 301 549"
};
var coverage = AUTOMATED_COVERAGE_DISCLAIMER;
var coverageCaveat = `Automated checks cover ${coverage.automatedCriteriaCount} of ${coverage.totalCriteriaCount} WCAG 2.2 criteria tracked by a11ygate. axe-core reports finding ~${coverage.automatedCoveragePercent}% of WCAG issues on average. The remaining criteria and checks require manual verification.`;
function escapeHtml(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
function sourceLine(component) {
  const line = component?.line;
  return line !== void 0 && Number.isSafeInteger(line) && line > 0 ? line : void 0;
}
function componentReference(component) {
  const line = sourceLine(component);
  const path = component?.filePath && (line ? `${component.filePath}:${line}` : component.filePath);
  const testId = component?.testId && `testId ${component.testId}`;
  return [path, testId].filter(Boolean).join(" \xB7 ") || component?.componentName;
}
function generateEvidenceHtml(report) {
  const date = escapeHtml(report.timestampUtc);
  const standard = escapeHtml(standards[report.standard]);
  const routeList = report.routes.map((route) => `<li><code>${escapeHtml(route)}</code></li>`).join("\n");
  const badge = (status) => `<span class="badge ${status.toLowerCase()}">${status}</span>`;
  const newFingerprints = new Set(report.diff?.newViolations.map(({ fingerprint }) => fingerprint));
  const existingFingerprints = new Set(report.diff?.existingViolations.map(({ fingerprint }) => fingerprint));
  const violationRows = report.violations.map((violation) => {
    const { fingerprint, ruleId, wcagCriterion, en301549Clause, impact, route, selector, htmlSnippet, message } = violation;
    let status = "\u2014";
    if (newFingerprints.has(fingerprint)) status = badge("NEW");
    else if (existingFingerprints.has(fingerprint)) status = badge("EXISTING");
    return `<tr>
  <td>${status}</td>
  <td>${escapeHtml(ruleId)}<br>WCAG ${escapeHtml(wcagCriterion)} \xB7 EN ${escapeHtml(en301549Clause)}</td>
  <td><code>${escapeHtml(route)}</code><br><code>${escapeHtml(selector)}</code></td>
  <td><code>${escapeHtml(componentReference(violation.component) ?? "\u2014")}</code></td>
  <td>${escapeHtml(impact)} \xB7 ${escapeHtml(message)}<pre><code>${escapeHtml(htmlSnippet)}</code></pre></td>
</tr>`;
  });
  const fixedRows = report.diff?.fixedEntries.map(({ ruleId, wcagCriterion, route, selector }) => `<tr>
  <td>${badge("FIXED")}</td>
  <td>${escapeHtml(ruleId)}<br>WCAG ${escapeHtml(wcagCriterion)}</td>
  <td><code>${escapeHtml(route)}</code><br><code>${escapeHtml(selector)}</code></td>
  <td>\u2014</td>
  <td>Previously recorded finding absent from this audit.</td>
</tr>`) ?? [];
  const rows = [...violationRows, ...fixedRows].join("\n");
  const checklist = MANUAL_WCAG22_CHECKLIST.map(({ criterion, en301549, title, verificationMethod }) => `<li>
  <label><input type="checkbox"> <strong>${escapeHtml(title)}</strong> (WCAG ${escapeHtml(criterion)} \xB7 EN ${escapeHtml(en301549)})</label>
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
${routeList ? `<ul>
${routeList}
</ul>` : "<p>No audited routes recorded.</p>"}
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
function markdownText(value) {
  return escapeHtml(value.replace(/\s+/g, " ").trim()).replace(/[\\`*_{}\[\]()!|]/g, "\\$&");
}
function generateVpatEn301549Markdown(report, productName) {
  const criteria = /* @__PURE__ */ new Map();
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
  const rows = [...criteria].sort(([left], [right]) => left.localeCompare(right, "en", { numeric: true })).map(([criterion, { clause, findings, method }]) => {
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
    `- **Product** \u2014 ${markdownText(productName)}`,
    `- **Evaluation date (UTC)** \u2014 ${markdownText(report.timestampUtc)}`,
    `- **Evaluation method** \u2014 a11ygate ${markdownText(report.toolVersion)} using the ${standards[report.standard]} profile`,
    `- **Audited routes** \u2014 ${routes || "None recorded"}`,
    `- **Automated audit outcome** \u2014 ${auditOutcome}`,
    "",
    coverageCaveat,
    "",
    "## Chapter 9 \u2014 Web",
    "",
    "Complete the manual review for each applicable criterion and enter a VPAT conformance level. Review applicable clauses outside this table before publishing.",
    "",
    "| EN 301 549 clause | WCAG criterion | Automated result | Conformance level | Remarks and explanations |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
    ""
  ].join("\n");
}
function artifactUri(filePath) {
  const path = filePath.replaceAll("\\", "/");
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  if (/^[A-Za-z]:\//.test(path)) return `file:///${path.slice(0, 2)}${encoded.slice(4)}`;
  if (path.startsWith("//")) return `file:${encoded}`;
  if (path.startsWith("/")) return `file://${encoded}`;
  return encoded;
}
function sarifLevel(impact) {
  return impact === "critical" || impact === "serious" ? "error" : "warning";
}
function generateSarifReport(report) {
  const ruleIndexes = /* @__PURE__ */ new Map();
  const rules = [];
  const results = [];
  for (const violation of report.violations) {
    const { ruleId, wcagCriterion, en301549Clause, impact, fingerprint, message, helpUrl, route, selector, component } = violation;
    const level = sarifLevel(impact);
    let ruleIndex = ruleIndexes.get(ruleId);
    if (ruleIndex === void 0) {
      ruleIndex = rules.length;
      ruleIndexes.set(ruleId, ruleIndex);
      rules.push({
        id: ruleId,
        shortDescription: { text: ruleId },
        fullDescription: { text: `WCAG ${wcagCriterion} / EN 301 549 ${en301549Clause}` },
        ...URL.canParse(helpUrl) ? { helpUri: new URL(helpUrl).href } : {},
        properties: { wcagCriterion, en301549Clause }
      });
    }
    const line = sourceLine(component);
    const locations = component?.filePath ? [{
      physicalLocation: {
        artifactLocation: { uri: artifactUri(component.filePath) },
        ...line === void 0 ? {} : { region: { startLine: line } }
      }
    }] : void 0;
    results.push({
      ruleId,
      ruleIndex,
      level,
      message: { text: message },
      ...locations ? { locations } : {},
      partialFingerprints: { a11ygateFingerprint: fingerprint },
      properties: { route, selector, ...component?.testId ? { testId: component.testId } : {} }
    });
  }
  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [{
      tool: { driver: { name: "a11ygate", version: report.toolVersion, rules } },
      results
    }]
  };
}
function generatePrCommentMarkdown(report) {
  const lines = ["## a11ygate accessibility audit", ""];
  const { diff } = report;
  const formatLocation = (ruleId, route, selector, component) => `- ${markdownText(ruleId)} \xB7 ${markdownText(route)} \xB7 ${markdownText(component ?? selector)}`;
  const formatViolation = ({ ruleId, route, selector, component }) => formatLocation(ruleId, route, selector, componentReference(component));
  if (!diff) {
    lines.push(`**${report.violations.length} findings.** Baseline comparison unavailable.`, "", ...report.violations.map(formatViolation));
    return lines.join("\n").trimEnd();
  }
  const { newViolations, existingViolations, fixedEntries } = diff;
  const outcome = newViolations.length ? "Accessibility gate failed." : "Accessibility gate passed.";
  lines.push(`**${outcome}** New ${newViolations.length} \xB7 Existing ${existingViolations.length} \xB7 Fixed ${fixedEntries.length}`);
  const groups = [
    { title: "New", findings: newViolations.map(formatViolation) },
    { title: "Existing", findings: existingViolations.map(formatViolation) },
    { title: "Fixed", findings: fixedEntries.map(({ ruleId, route, selector }) => formatLocation(ruleId, route, selector)) }
  ];
  for (const { title, findings } of groups) {
    if (findings.length) lines.push("", `### ${title}`, "", ...findings);
  }
  return lines.join("\n");
}

// src/fingerprint.ts
import { createHash } from "crypto";
function computeViolationFingerprint(ruleId, route, selector) {
  return createHash("sha256").update(JSON.stringify([ruleId, route, selector])).digest("hex").slice(0, 16);
}

// src/component_mapper.ts
import { readdirSync, readFileSync as readFileSync2 } from "fs";
import { basename, extname, join as join2, relative, sep } from "path";
var openingTag = /<([a-z][\w.:-]*)(?=[\s/>])/iy;
var closingTag = /<\/([a-z][\w.:-]*)\s*>/iy;
var attributeName = /[^\s=/>"'{}<]+/y;
var voidTags = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));
var ignoredDirectories = /* @__PURE__ */ new Set([".git", ".next", "node_modules", "dist", "coverage"]);
function skipWhitespace(source, start) {
  while (start < source.length && /\s/.test(source[start])) start++;
  return start;
}
function afterDelimiter(source, delimiter, start) {
  const end = source.indexOf(delimiter, start);
  return end === -1 ? source.length : end + delimiter.length;
}
function afterQuote(source, start, escaped) {
  for (let cursor = start + 1; cursor < source.length; cursor++) {
    if (escaped && source[cursor] === "\\") cursor++;
    else if (source[cursor] === source[start]) return cursor + 1;
  }
  return source.length;
}
function skipCodeToken(source, start) {
  const char = source[start];
  if (char === '"' || char === "'" || char === "`") return afterQuote(source, start, true);
  if (source.startsWith("//", start)) return afterDelimiter(source, "\n", start + 2);
  if (source.startsWith("/*", start)) return afterDelimiter(source, "*/", start + 2);
  return start;
}
function afterExpression(source, start) {
  let depth = 1;
  for (let cursor = start + 1; cursor < source.length; ) {
    const next = skipCodeToken(source, cursor);
    if (next > cursor) {
      cursor = next;
      continue;
    }
    if (source[cursor] === "{") depth++;
    if (source[cursor] === "}" && --depth === 0) return cursor + 1;
    cursor++;
  }
  return source.length;
}
function literalExpression(value) {
  const literal = value.trim();
  if (!/^["'`]/.test(literal) || afterQuote(literal, 0, true) !== literal.length) return void 0;
  if (literal.length < 2 || literal[0] !== literal.at(-1)) return void 0;
  if (literal.startsWith("`") && literal.includes("${")) return void 0;
  return literal.slice(1, -1).replace(/\\(["'`\\])/g, "$1");
}
function readOpeningTag(source, start, jsx) {
  openingTag.lastIndex = start;
  const name = openingTag.exec(source)?.[1];
  if (!name) return void 0;
  const attributes = /* @__PURE__ */ new Map();
  let cursor = openingTag.lastIndex;
  while (cursor < source.length) {
    cursor = skipWhitespace(source, cursor);
    const selfClosing = source.startsWith("/>", cursor);
    if (selfClosing || source[cursor] === ">") {
      return { name, start, end: cursor + (selfClosing ? 2 : 1), selfClosing, attributes, hasText: false };
    }
    if (jsx && source[cursor] === "{") {
      cursor = afterExpression(source, cursor);
      continue;
    }
    attributeName.lastIndex = cursor;
    const attribute = attributeName.exec(source)?.[0];
    if (!attribute) return void 0;
    const offset = cursor;
    cursor = skipWhitespace(source, attributeName.lastIndex);
    let value = "";
    let expression = false;
    if (source[cursor] === "=") {
      cursor = skipWhitespace(source, cursor + 1);
      const startValue = cursor;
      const quote = source[cursor];
      if (quote === '"' || quote === "'") {
        cursor = afterQuote(source, cursor, false);
        value = source.slice(startValue + 1, cursor - 1);
      } else if (jsx && quote === "{") {
        cursor = afterExpression(source, cursor);
        value = source.slice(startValue + 1, cursor - 1);
        expression = true;
      } else if (!jsx) {
        const unquoted = /^[^\s"'=<>`]+/.exec(source.slice(cursor))?.[0];
        if (!unquoted) return void 0;
        value = unquoted;
        cursor += unquoted.length;
      } else {
        return void 0;
      }
    }
    attributes.set(jsx ? attribute : attribute.toLowerCase(), { value, offset, expression });
  }
  return void 0;
}
function getLiteralMarkupAttribute(tag, name) {
  const attribute = tag.attributes.get(name);
  return attribute?.expression ? literalExpression(attribute.value) : attribute?.value;
}
function markupHandlerCalls(tag, attributeName2, method) {
  const handler = tag.attributes.get(attributeName2)?.value ?? "";
  const call = /\.\s*([\w$]+)\s*(?:\?\.)?\s*\(/y;
  for (let cursor = 0; cursor < handler.length; ) {
    const next = skipCodeToken(handler, cursor);
    if (next > cursor) {
      cursor = next;
      continue;
    }
    call.lastIndex = cursor++;
    if (call.exec(handler)?.[1] === method) return true;
  }
  return false;
}
function scanMarkupOpeningTags(source, jsx) {
  const tags = [];
  function scanCode(start, end, parent) {
    for (let cursor = start; cursor < end; ) {
      const next = skipCodeToken(source, cursor);
      if (next > cursor) cursor = next;
      else if (source[cursor] === "<") cursor = scanElement(cursor, end, parent);
      else cursor++;
    }
  }
  function scanElement(start, end, parent) {
    if (jsx && source.startsWith("<>", start)) return scanChildren(start + 2, end, parent, "");
    const tag = readOpeningTag(source, start, jsx);
    if (!tag) return start + 1;
    const name = jsx ? tag.name : tag.name.toLowerCase();
    const isVoid = voidTags.has(name);
    if (jsx && !tag.selfClosing && !isVoid && !source.includes(`</${name}`, tag.end)) return start + 1;
    tag.parent = parent;
    tags.push(tag);
    for (const attribute of tag.attributes.values()) {
      if (attribute.expression) {
        const valueStart = source.indexOf("{", attribute.offset) + 1;
        scanCode(valueStart, valueStart + attribute.value.length);
      }
    }
    if (tag.selfClosing || isVoid) return tag.end;
    if (name === "script" || name === "style") {
      const close = new RegExp(`</${name}\\s*>`, "ig");
      close.lastIndex = tag.end;
      return close.exec(source) ? close.lastIndex : end;
    }
    const next = scanChildren(tag.end, end, tag, name);
    if (parent && name !== "svg" && tag.hasText) parent.hasText = true;
    return next;
  }
  function scanChildren(start, end, parent, name) {
    for (let cursor = start; cursor < end; ) {
      if (source.startsWith("<!--", cursor)) {
        cursor = afterDelimiter(source, "-->", cursor + 4);
      } else if (name === "" && source.startsWith("</>", cursor)) {
        return cursor + 3;
      } else if (source.startsWith("</", cursor)) {
        closingTag.lastIndex = cursor;
        const closingName = closingTag.exec(source)?.[1];
        if (!closingName) return cursor + 1;
        if (name === (jsx ? closingName : closingName.toLowerCase())) return closingTag.lastIndex;
        if (name !== void 0) return cursor;
        cursor = closingTag.lastIndex;
      } else if (source[cursor] === "<") {
        cursor = scanElement(cursor, end, parent);
      } else if (jsx && source[cursor] === "{") {
        const next = afterExpression(source, cursor);
        const expressionEnd = Math.min(next - 1, end);
        if (parent && literalExpression(source.slice(cursor + 1, expressionEnd))?.trim()) parent.hasText = true;
        scanCode(cursor + 1, expressionEnd, parent);
        cursor = next;
      } else {
        if (parent && /\S/.test(source[cursor])) parent.hasText = true;
        cursor++;
      }
    }
    return end;
  }
  if (jsx) scanCode(0, source.length);
  else scanChildren(0, source.length);
  return tags;
}
function resolveComponentSource(input) {
  const snippet = scanMarkupOpeningTags(input.htmlSnippet, false)[0];
  const snippetAttribute = (name) => snippet && getLiteralMarkupAttribute(snippet, name);
  const selectorAttribute = (name) => {
    const match = new RegExp(`\\[\\s*${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s\\]]+))`, "i").exec(input.selector);
    return match?.[1] ?? match?.[2] ?? match?.[3];
  };
  const testId = input.testId || snippetAttribute("data-testid") || selectorAttribute("data-testid");
  const componentName = input.componentAttr || snippetAttribute("data-component") || selectorAttribute("data-component");
  const hints = input.sourcemapHints;
  for (const key of [input.selector, testId, componentName]) {
    const hint = key && hints && Object.hasOwn(hints, key) ? hints[key] : void 0;
    if (hint) return { ...hint, ...testId ? { testId } : {}, matchedBy: "sourcemap" };
  }
  const sourceFile = snippetAttribute("data-source-file") || selectorAttribute("data-source-file");
  if (componentName || sourceFile) {
    const location = /^(.*?):(\d+)(?::\d+)?$/.exec(sourceFile ?? "");
    const filePath = location?.[1] ?? sourceFile;
    const line = Number(snippetAttribute("data-source-line") || location?.[2]);
    return {
      ...componentName ? { componentName } : {},
      ...filePath ? { filePath } : {},
      ...Number.isSafeInteger(line) && line > 0 ? { line } : {},
      ...testId ? { testId } : {},
      matchedBy: "data-component"
    };
  }
  if (testId) return { testId, matchedBy: "data-testid" };
  const target = input.selector.replace(/\[[^\]]*\]/g, "").trim().split(/[\s>+~]+/).at(-1) ?? "";
  const selectorName = /[#.]([\w-]+)/.exec(target)?.[1] ?? /^[a-z][\w-]*/i.exec(target)?.[0];
  return { ...selectorName ? { componentName: selectorName } : {}, matchedBy: "selector" };
}
function scanWorkspaceComponentIndex(rootDir) {
  const index = /* @__PURE__ */ new Map();
  function visit(directory) {
    const entries = readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : a.name === b.name ? 0 : 1);
    for (const entry of entries) {
      const path = join2(directory, entry.name);
      if (entry.isDirectory() && !ignoredDirectories.has(entry.name)) visit(path);
      if (!entry.isFile() || !/\.[jt]sx$/i.test(entry.name)) continue;
      const source = readFileSync2(path, "utf8");
      const filePath = relative(rootDir, path).split(sep).join("/");
      const defaultComponent = /\bexport\s+default\s+(?:(?:async\s+)?function|class)\s+([A-Z]\w*)/.exec(source)?.[1] ?? basename(path, extname(path));
      const tags = scanMarkupOpeningTags(source, true);
      const componentNames = /* @__PURE__ */ new Map();
      for (const tag of tags) {
        const name = getLiteralMarkupAttribute(tag, "data-component") || tag.parent && componentNames.get(tag.parent) || defaultComponent;
        componentNames.set(tag, name);
        for (const attribute of ["data-component", "data-testid"]) {
          const value = getLiteralMarkupAttribute(tag, attribute);
          if (!value || index.has(value)) continue;
          const offset = tag.attributes.get(attribute).offset;
          const line = source.slice(0, offset).split(/\r\n|\n|\r/).length;
          index.set(value, { componentName: name, filePath, line });
        }
      }
    }
  }
  visit(rootDir);
  return Object.fromEntries(index);
}

// src/wcag22_rules.ts
var targetSizeRule = {
  ruleId: "wcag22-target-size",
  wcagCriterion: "2.5.8",
  en301549Clause: "9.2.5.8",
  impact: "moderate",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html"
};
var focusNotObscuredRule = {
  ruleId: "wcag22-focus-not-obscured",
  wcagCriterion: "2.4.11",
  en301549Clause: "9.2.4.11",
  impact: "serious",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html"
};
var consistentHelpRule = {
  ruleId: "wcag22-consistent-help",
  wcagCriterion: "3.2.6",
  en301549Clause: "9.3.2.6",
  impact: "moderate",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/consistent-help.html"
};
var accessibleAuthRule = {
  ruleId: "wcag22-accessible-auth",
  wcagCriterion: "3.3.8",
  en301549Clause: "9.3.3.8",
  impact: "serious",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html"
};
var imageAltRule = {
  ruleId: "image-alt",
  wcagCriterion: "1.1.1",
  en301549Clause: "9.1.1.1",
  impact: "serious",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html"
};
var minimumTargetSize = 24;
function isSmallTarget(width, height) {
  return width !== void 0 && width < minimumTargetSize || height !== void 0 && height < minimumTargetSize;
}
function createViolation(rule, route, sample, message, source = "wcag22-custom") {
  const { selector, html, testId, componentAttr } = sample;
  return {
    ...rule,
    fingerprint: computeViolationFingerprint(rule.ruleId, route, selector),
    source,
    route,
    selector,
    htmlSnippet: html,
    message,
    component: resolveComponentSource({ selector, htmlSnippet: html, testId, componentAttr })
  };
}
function evaluateTargetSize(route, targets) {
  return targets.filter(({ width, height, isInlineTextLink }) => !isInlineTextLink && isSmallTarget(width, height)).map((target) => createViolation(
    targetSizeRule,
    route,
    target,
    `Interactive target measures ${target.width} \xD7 ${target.height} CSS pixels. Use at least 24 \xD7 24 CSS pixels.`
  ));
}
function obscuredFraction({ elementRect, obscuringRects }) {
  if (elementRect.right <= elementRect.left || elementRect.bottom <= elementRect.top) return 0;
  const elementArea = (elementRect.right - elementRect.left) * (elementRect.bottom - elementRect.top);
  const intersections = obscuringRects.map((rect) => ({
    left: Math.max(rect.left, elementRect.left),
    right: Math.min(rect.right, elementRect.right),
    top: Math.max(rect.top, elementRect.top),
    bottom: Math.min(rect.bottom, elementRect.bottom)
  })).filter((rect) => rect.left < rect.right && rect.top < rect.bottom);
  const edges = Array.from(new Set(intersections.flatMap(({ left, right }) => [left, right]))).sort((a, b) => a - b);
  let area = 0;
  for (let i = 1; i < edges.length; i++) {
    const left = edges[i - 1];
    const right = edges[i];
    const intervals = intersections.filter((rect) => rect.left <= left && rect.right >= right).sort((a, b) => a.top - b.top);
    let bottom = elementRect.top;
    for (const interval of intervals) {
      area += (right - left) * Math.max(0, interval.bottom - Math.max(bottom, interval.top));
      bottom = Math.max(bottom, interval.bottom);
    }
  }
  return area / elementArea;
}
function evaluateFocusNotObscured(route, samples) {
  return samples.flatMap((sample) => {
    const fraction = obscuredFraction(sample);
    return fraction >= 0.5 ? [createViolation(
      focusNotObscuredRule,
      route,
      sample,
      `Fixed or sticky content obscures ${Math.round(fraction * 100)}% of the focused element.`
    )] : [];
  });
}
function evaluateConsistentHelp(snapshots) {
  const referenceOrder = /* @__PURE__ */ new Map();
  const violations = [];
  for (const { route, helpControls } of snapshots) {
    const seenLabels = /* @__PURE__ */ new Set();
    const controls = [...helpControls].sort((a, b) => a.orderIndex - b.orderIndex).flatMap((control) => {
      const key = control.label.trim().replace(/\s+/g, " ").toLowerCase();
      if (!key || seenLabels.has(key)) return [];
      seenLabels.add(key);
      return [{ ...control, key }];
    });
    const reportedSelectors = /* @__PURE__ */ new Set();
    for (const [i, first] of controls.entries()) {
      for (const second of controls.slice(i + 1)) {
        if (second.orderIndex === first.orderIndex) continue;
        const key = JSON.stringify([first.key, second.key].sort());
        const reference = referenceOrder.get(key);
        if (!reference) {
          referenceOrder.set(key, { first: first.key, route });
        } else if (reference.route !== route && reference.first !== first.key && !reportedSelectors.has(first.selector)) {
          violations.push(createViolation(
            consistentHelpRule,
            route,
            { selector: first.selector, html: "" },
            `\u201C${first.label}\u201D appears before \u201C${second.label}\u201D here and after it on ${reference.route}.`
          ));
          reportedSelectors.add(first.selector);
        }
      }
    }
  }
  return violations;
}
function evaluateAccessibleAuth(route, controls) {
  return controls.flatMap((control) => {
    const problems = [];
    if (control.blocksPaste) problems.push("blocks paste");
    if (!control.hasAutocomplete) problems.push("omits autocomplete");
    if (control.hasCognitiveTestOnly) problems.push("requires a cognitive test without an alternative");
    if (!problems.length) return [];
    return [createViolation(
      accessibleAuthRule,
      route,
      control,
      `Authentication control ${problems.join(", ")}.`
    )];
  });
}
function explicitButtonSize(tag) {
  const dimensions = {};
  const classes = getLiteralMarkupAttribute(tag, "className") ?? getLiteralMarkupAttribute(tag, "class");
  for (const token of classes?.split(/\s+/) ?? []) {
    const match = /^(w|h|size)-(\d+(?:\.\d+)?|\[(\d+(?:\.\d+)?)px\])$/.exec(token);
    if (!match) continue;
    const pixels = match[3] === void 0 ? Number(match[2]) * 4 : Number(match[3]);
    if (match[1] !== "h") dimensions.width = pixels;
    if (match[1] !== "w") dimensions.height = pixels;
  }
  const style = getLiteralMarkupAttribute(tag, "style");
  if (style !== void 0) {
    for (const declaration of style.split(";")) {
      const property = /^\s*(width|height)\s*:\s*(.*?)\s*$/i.exec(declaration);
      if (!property) continue;
      const length = /^(\d+(?:\.\d+)?)px(?:\s*!important)?$/i.exec(property[2]);
      dimensions[property[1].toLowerCase()] = length ? Number(length[1]) : void 0;
    }
  } else {
    const expression = tag.attributes.get("style")?.value;
    if (expression) {
      for (const match of expression.matchAll(/(?:^|[{,])\s*["']?(width|height)["']?\s*:\s*([^,}]+)/g)) {
        const length = /^(?:(\d+(?:\.\d+)?)|["'](\d+(?:\.\d+)?)px["'])\s*$/.exec(match[2]);
        dimensions[match[1]] = length ? Number(length[1] ?? length[2]) : void 0;
      }
    }
  }
  return dimensions;
}
function selectorForTag(tag, parentSelector, index, jsx) {
  const id = getLiteralMarkupAttribute(tag, "id");
  if (id && /^[a-z_][\w-]*$/i.test(id)) return `#${id}`;
  const testId = getLiteralMarkupAttribute(tag, "data-testid");
  if (testId) {
    const escaped = testId.replace(/["\\\n\r\f]/g, (char) => `\\${char.codePointAt(0).toString(16)} `);
    return `[data-testid="${escaped}"]`;
  }
  const selector = `${jsx ? tag.name : tag.name.toLowerCase()}:nth-of-type(${index})`;
  return parentSelector ? `${parentSelector} > ${selector}` : selector;
}
function evaluateStaticHtmlAndJsx(source, filePath, route = filePath) {
  const jsx = /\.(?:[jt]sx|[cm]?js)$/i.test(filePath);
  const tags = scanMarkupOpeningTags(source, jsx);
  const violations = [];
  const selectors = /* @__PURE__ */ new Map();
  const componentNames = /* @__PURE__ */ new Map();
  const siblingCounts = /* @__PURE__ */ new Map();
  for (const tag of tags) {
    const name = jsx ? tag.name : tag.name.toLowerCase();
    const siblingKey = `${tag.parent?.start ?? -1}:${name}`;
    const index = (siblingCounts.get(siblingKey) ?? 0) + 1;
    siblingCounts.set(siblingKey, index);
    const selector = selectorForTag(tag, tag.parent && selectors.get(tag.parent), index, jsx);
    selectors.set(tag, selector);
    const componentAttr = getLiteralMarkupAttribute(tag, "data-component") || tag.parent && componentNames.get(tag.parent);
    if (componentAttr) componentNames.set(tag, componentAttr);
    let rule;
    let message;
    const role = getLiteralMarkupAttribute(tag, "role");
    const inputType = getLiteralMarkupAttribute(tag, "type")?.toLowerCase();
    if (name === "img" && !tag.attributes.has("alt")) {
      rule = imageAltRule;
      message = "Image is missing an alt attribute.";
    } else if ((name === "button" || role === "button") && !tag.hasText) {
      const { width, height } = explicitButtonSize(tag);
      if (!isSmallTarget(width, height)) continue;
      rule = targetSizeRule;
      message = "Icon button has an explicit dimension below 24 CSS pixels.";
    } else if (name === "input" && inputType === "password" && markupHandlerCalls(tag, jsx ? "onPaste" : "onpaste", "preventDefault")) {
      rule = accessibleAuthRule;
      message = "Password input blocks paste.";
    } else {
      continue;
    }
    const html = source.slice(tag.start, tag.end);
    const testId = getLiteralMarkupAttribute(tag, "data-testid");
    const violation = createViolation(rule, route, { selector, html, testId, componentAttr }, message, "static-jsx");
    const line = source.slice(0, tag.start).split(/\r\n|\n|\r/).length;
    violation.component = { ...violation.component, filePath, line };
    violations.push(violation);
  }
  return violations;
}

// src/runner.ts
import { execFileSync } from "child_process";
import { existsSync, readdirSync as readdirSync2, statSync } from "fs";
import { homedir } from "os";
import { dirname as dirname2, join as join3, resolve } from "path";
import { fileURLToPath, pathToFileURL } from "url";

// package.json
var version = "0.1.0";

// src/runner.ts
var wcag21Tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
function isMissing(error) {
  return error?.code === "ENOENT";
}
function resolveChromiumExecutablePath() {
  const override = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  if (override) return override;
  const cache = join3(homedir(), ".cache", "ms-playwright");
  if (statSync(cache, { throwIfNoEntry: false })?.isDirectory()) {
    const revisions = readdirSync2(cache);
    const newestFirst = (left, right) => right.localeCompare(left, "en", { numeric: true });
    for (const [prefix, directory, executable] of [
      [/^chromium-\d+$/, /^chrome-linux/, "chrome"],
      [/^chromium_headless_shell-\d+$/, /^chrome-linux/, "headless_shell"],
      [/^chromium_headless_shell-\d+$/, /^chrome-headless-shell-linux/, "chrome-headless-shell"]
    ]) {
      for (const revision of revisions.filter((entry) => prefix.test(entry)).sort(newestFirst)) {
        const location = join3(cache, revision);
        if (!statSync(location, { throwIfNoEntry: false })?.isDirectory()) continue;
        for (const entry of readdirSync2(location).filter((name) => directory.test(name)).sort(newestFirst)) {
          const path = join3(location, entry, executable);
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
    "/Applications/Chromium.app/Contents/MacOS/Chromium"
  ]) {
    if (statSync(sysCandidate, { throwIfNoEntry: false })?.isFile()) return sysCandidate;
  }
  return void 0;
}
function collectPage(route) {
  const interactiveSelector = [
    "a[href]",
    "area[href]",
    "button",
    "input:not([type=hidden])",
    "select",
    "textarea",
    "summary",
    "[contenteditable]:not([contenteditable=false])",
    "[tabindex]",
    "[role~=button]",
    "[role~=link]",
    "[role~=checkbox]",
    "[role~=radio]",
    "[role~=switch]",
    "[role~=tab]",
    "[role~=menuitem]",
    "[role~=option]",
    "[role~=slider]",
    "[role~=combobox]"
  ].join(", ");
  function selectorFor(element) {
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
  function elementDetails(element) {
    return {
      selector: selectorFor(element),
      html: element.outerHTML.slice(0, 2e3),
      testId: element.getAttribute("data-testid") ?? void 0,
      componentAttr: element.closest("[data-component]")?.getAttribute("data-component") ?? void 0
    };
  }
  function visible(element) {
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  }
  function isInlineTextLink(element) {
    return element.matches("a[href], [role~=link]") && Boolean(element.textContent?.trim()) && getComputedStyle(element).display === "inline" && Array.from(element.parentElement?.childNodes ?? []).some((sibling) => {
      if (sibling === element || !sibling.textContent?.trim()) return false;
      return sibling.nodeType === Node.TEXT_NODE || sibling instanceof Element && !sibling.matches(interactiveSelector) && getComputedStyle(sibling).display === "inline";
    });
  }
  function collectFocus() {
    const focused = document.activeElement;
    if (!focused || focused === document.body || focused === document.documentElement || !visible(focused)) return;
    const { top, bottom, left, right } = focused.getBoundingClientRect();
    const elementRect = { top, bottom, left, right };
    const obscuringRects = [];
    for (const overlay of document.querySelectorAll("*")) {
      if (overlay.contains(focused) || focused.contains(overlay)) continue;
      const { position } = getComputedStyle(overlay);
      if (position !== "fixed" && position !== "sticky" || !visible(overlay)) continue;
      const bounds = overlay.getBoundingClientRect();
      const overlap = {
        top: Math.max(top, bounds.top, 0),
        bottom: Math.min(bottom, bounds.bottom, innerHeight),
        left: Math.max(left, bounds.left, 0),
        right: Math.min(right, bounds.right, innerWidth)
      };
      if (overlap.top >= overlap.bottom || overlap.left >= overlap.right) continue;
      const hit = document.elementFromPoint(
        (overlap.left + overlap.right) / 2,
        (overlap.top + overlap.bottom) / 2
      );
      if (hit && overlay.contains(hit)) obscuringRects.push({ selector: selectorFor(overlay), ...overlap });
    }
    return { ...elementDetails(focused), elementRect, obscuringRects };
  }
  const controls = Array.from(document.querySelectorAll(interactiveSelector)).filter((element) => !element.matches(":disabled") && !element.closest("[inert], [aria-disabled=true]") && visible(element));
  const targets = controls.filter((element) => !element.matches("a:not([href]):not([role]), [tabindex]:not([role]):not(button, input, select, textarea, a, summary, [contenteditable])")).map((element) => {
    const { width, height } = element.getBoundingClientRect();
    return {
      ...elementDetails(element),
      tagName: element.localName,
      width,
      height,
      isInlineTextLink: isInlineTextLink(element)
    };
  });
  const helpControls = [];
  for (const [orderIndex, element] of controls.entries()) {
    const label = (element.getAttribute("aria-label") || element.textContent?.trim() || element.getAttribute("title") || element.getAttribute("value") || "").trim();
    if (/\b(help|support|contact|faq|chat)\b/i.test(label) || element.matches('a[href^="mailto:"], a[href^="tel:"]')) {
      helpControls.push({ label, selector: selectorFor(element), orderIndex });
    }
  }
  function collectAuth() {
    const samples = [];
    for (const element of controls) {
      const autocomplete = element.getAttribute("autocomplete")?.trim().toLowerCase().split(/\s+/) ?? [];
      const isAuthInput = element instanceof HTMLInputElement && (element.type === "password" || autocomplete.some((token) => /^(username|current-password|new-password|one-time-code)$/.test(token)) || /^(text|email|tel)$/.test(element.type) && Boolean(element.form?.querySelector("input[type=password]")));
      const hasCognitiveTestOnly = element.matches('[data-cognitive-test-only="true"]');
      if (!isAuthInput && !hasCognitiveTestOnly) continue;
      let blocksPaste = false;
      if (isAuthInput) {
        const clipboardData = new DataTransfer();
        clipboardData.setData("text/plain", autocomplete.includes("one-time-code") ? "123456" : "a11ygate");
        blocksPaste = !element.dispatchEvent(new ClipboardEvent("paste", {
          bubbles: true,
          cancelable: true,
          composed: true,
          clipboardData
        }));
      }
      samples.push({
        ...elementDetails(element),
        type: element instanceof HTMLInputElement ? element.type : element.localName,
        blocksPaste,
        hasAutocomplete: !isAuthInput || autocomplete.some(Boolean) && !autocomplete.includes("off"),
        hasCognitiveTestOnly
      });
    }
    return samples;
  }
  const focusableCount = document.querySelectorAll(`${interactiveSelector}, iframe, audio[controls], video[controls]`).length;
  return { targets, helpSnapshot: { route, helpControls }, focusableCount, collectFocus, collectAuth };
}
async function loadPlaywrightRuntime() {
  try {
    const [{ chromium }, { AxeBuilder }] = await Promise.all([
      import("playwright-core"),
      import("@axe-core/playwright")
    ]);
    return { chromium, AxeBuilder };
  } catch (error) {
    const code = error?.code;
    const pkgRoot = resolve(dirname2(fileURLToPath(import.meta.url)), "..");
    const allowBootstrap = process.env.GITHUB_ACTIONS === "true" || process.env.A11YGATE_AUTO_BOOTSTRAP === "1";
    if (code === "ERR_MODULE_NOT_FOUND" && allowBootstrap && existsSync(join3(pkgRoot, "package-lock.json"))) {
      execFileSync("npm", ["ci", "--omit=dev", "--ignore-scripts", "--no-audit", "--no-fund"], {
        cwd: pkgRoot,
        stdio: "pipe",
        timeout: 12e4
      });
      const pwUrl = pathToFileURL(join3(pkgRoot, "node_modules", "playwright-core", "index.mjs")).href;
      const axeUrl = pathToFileURL(join3(pkgRoot, "node_modules", "@axe-core", "playwright", "dist", "index.mjs")).href;
      const [{ chromium }, { AxeBuilder }] = await Promise.all([
        import(pwUrl),
        import(axeUrl)
      ]);
      return { chromium, AxeBuilder };
    }
    throw error;
  }
}
var PlaywrightAuditDriver = class {
  browser;
  async auditRoute({ baseUrl, route, standard, timeoutMs = 3e4 }) {
    const { chromium, AxeBuilder } = await loadPlaywrightRuntime();
    this.browser ??= chromium.launch({
      headless: true,
      executablePath: resolveChromiumExecutablePath(),
      args: process.platform === "linux" ? ["--no-sandbox", "--disable-setuid-sandbox"] : void 0,
      timeout: timeoutMs
    });
    const context = await (await this.browser).newContext();
    let timer;
    const deadline = new Promise((_, reject) => {
      if (timeoutMs > 0) timer = setTimeout(() => reject(new Error(`Audit of ${route} timed out after ${timeoutMs} ms`)), timeoutMs);
    });
    const audit = async () => {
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
        ({ targets: targets2, helpSnapshot: helpSnapshot2, focusableCount: focusableCount2 }) => ({ targets: targets2, helpSnapshot: helpSnapshot2, focusableCount: focusableCount2 }),
        dom
      );
      const focusSamples = [];
      const seen = /* @__PURE__ */ new Set();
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
  async close() {
    const browser = await this.browser?.catch(() => void 0);
    this.browser = void 0;
    await browser?.close();
  }
};
function normalizeAxeViolations(route, violations) {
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
        message: node.failureSummary ? `${help}
${node.failureSummary}` : help,
        helpUrl
      };
    });
  });
}
function createAuditReport(report, baselinePath) {
  const result = {
    ...report,
    ...AUTOMATED_COVERAGE_DISCLAIMER,
    toolVersion: version,
    timestampUtc: (/* @__PURE__ */ new Date()).toISOString()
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
async function runAudit({
  baseUrl,
  routes,
  standard,
  workspaceDir,
  baselinePath,
  driver = new PlaywrightAuditDriver(),
  timeoutMs
}) {
  const snapshots = [];
  const findings = [];
  const includeWcag22 = standard !== "wcag21aa";
  try {
    for (const route of routes) {
      const snapshot = await driver.auditRoute({ baseUrl, route, standard, timeoutMs });
      findings.push(...normalizeAxeViolations(route, snapshot.axeViolations));
      if (includeWcag22) {
        snapshots.push(snapshot.helpSnapshot);
        findings.push(
          ...evaluateTargetSize(route, snapshot.targets),
          ...evaluateFocusNotObscured(route, snapshot.focusSamples),
          ...evaluateAccessibleAuth(route, snapshot.authControls)
        );
      }
    }
    if (includeWcag22) findings.push(...evaluateConsistentHelp(snapshots));
  } finally {
    await driver.close?.();
  }
  const sourcemapHints = workspaceDir ? scanWorkspaceComponentIndex(workspaceDir) : void 0;
  const violations = findings.map((violation) => ({
    ...violation,
    component: resolveComponentSource({
      selector: violation.selector,
      htmlSnippet: violation.htmlSnippet,
      testId: violation.component?.testId,
      componentAttr: violation.component?.matchedBy === "data-component" ? violation.component.componentName : void 0,
      sourcemapHints
    })
  }));
  return createAuditReport(
    { baseUrl, routes, standard, violations },
    baselinePath && resolve(workspaceDir ?? process.cwd(), baselinePath)
  );
}
export {
  AUTOMATED_COVERAGE_DISCLAIMER,
  MANUAL_WCAG22_CHECKLIST,
  PlaywrightAuditDriver,
  computeViolationFingerprint,
  createBaseline,
  diffAgainstBaseline,
  evaluateAccessibleAuth,
  evaluateConsistentHelp,
  evaluateFocusNotObscured,
  evaluateStaticHtmlAndJsx,
  evaluateTargetSize,
  generateEvidenceHtml,
  generatePrCommentMarkdown,
  generateSarifReport,
  generateVpatEn301549Markdown,
  readBaseline,
  resolveChromiumExecutablePath,
  resolveComponentSource,
  runAudit,
  scanWorkspaceComponentIndex,
  writeBaseline
};
