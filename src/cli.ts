#!/usr/bin/env node
import { readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { Command, CommanderError } from "commander";
import { createBaseline, diffAgainstBaseline, writeBaseline } from "./baseline";
import {
  generateEvidenceHtml,
  generatePrCommentMarkdown,
  generateSarifReport,
  generateVpatEn301549Markdown,
} from "./evidence";
import { createAuditReport, parseRoutes, parseStandard, runAudit } from "./runner";
import type { A11yStandard, A11yViolation } from "./types";
import { evaluateStaticHtmlAndJsx } from "./wcag22_rules";

interface CheckOptions {
  url?: string;
  routes: string;
  standard: string;
  baseline?: string;
  updateBaseline?: boolean;
  html?: string;
  sarif?: string;
  vpat?: string;
  workspace: string;
  staticOnly?: boolean;
}

function scanStaticWorkspace(workspace: string, standard: A11yStandard) {
  const ignoredDirectories = new Set([".git", ".next", "node_modules", "dist", "coverage"]);
  const routes: string[] = [];
  const violations: A11yViolation[] = [];

  function visit(directory: string): void {
    const entries = readdirSync(directory, { withFileTypes: true })
      .sort((left, right) => left.name.localeCompare(right.name, "en"));
    for (const entry of entries) {
      const path = join(directory, entry.name);
      if (entry.isDirectory() && !ignoredDirectories.has(entry.name)) visit(path);
      if (!entry.isFile() || !/\.(?:[jt]sx|[cm]?js|html?)$/i.test(entry.name)) continue;
      const filePath = relative(workspace, path).split(sep).join("/");
      routes.push(filePath);
      const findings = evaluateStaticHtmlAndJsx(readFileSync(path, "utf8"), filePath);
      violations.push(...findings.filter(({ ruleId }) => standard !== "wcag21aa" || !ruleId.startsWith("wcag22-")));
    }
  }

  visit(workspace);
  return { routes, violations };
}

async function check(options: CheckOptions): Promise<number> {
  const standard = parseStandard(options.standard);
  const workspaceDir = resolve(options.workspace);
  const baseline = options.baseline ?? (options.updateBaseline ? "a11y-baseline.json" : undefined);
  const baselinePath = baseline && resolve(workspaceDir, baseline);
  const comparisonPath = options.updateBaseline ? undefined : baselinePath;
  const baseUrl = options.url?.trim() ?? "";
  if (!options.staticOnly && !baseUrl) throw new Error("--url is required for a browser audit.");

  const report = options.staticOnly
    ? createAuditReport({ baseUrl, standard, ...scanStaticWorkspace(workspaceDir, standard) }, comparisonPath)
    : await runAudit({
      baseUrl, standard, workspaceDir, baselinePath: comparisonPath, routes: parseRoutes(options.routes),
    });

  if (options.updateBaseline && baselinePath) {
    const updated = createBaseline(report.violations, standard);
    writeBaseline(baselinePath, updated);
    report.diff = diffAgainstBaseline(report.violations, updated);
  }
  if (options.html) writeFileSync(options.html, generateEvidenceHtml(report));
  if (options.sarif) writeFileSync(options.sarif, `${JSON.stringify(generateSarifReport(report), null, 2)}\n`);
  if (options.vpat) writeFileSync(options.vpat, generateVpatEn301549Markdown(report, baseUrl || workspaceDir));
  console.log(generatePrCommentMarkdown(report));
  return (report.diff?.newViolations.length ?? report.violations.length) > 0 ? 1 : 0;
}

export async function runCli(argv: string[]): Promise<number> {
  const program = new Command().name("a11ygate").description("Accessibility audit and baseline gate").exitOverride();
  let exitCode = 0;
  program.command("check")
    .description("Check a site or workspace for accessibility violations")
    .option("--url <baseUrl>", "Base URL of the site to audit")
    .option("--routes <routes>", "Comma-separated routes", "/")
    .option("--standard <standard>", "wcag21aa, wcag22aa, or en301549", "wcag22aa")
    .option("--baseline <file>", "Baseline JSON path relative to the workspace")
    .option("--update-baseline", "Record findings in the baseline")
    .option("--html <file>", "Write an HTML Evidence Pack")
    .option("--sarif <file>", "Write a SARIF 2.1.0 report")
    .option("--vpat <file>", "Write a draft EN 301 549 VPAT in Markdown")
    .option("--workspace <dir>", "Workspace for source lookup and static checks", ".")
    .option("--static-only", "Scan HTML and JSX source files without launching a browser")
    .action(async (options: CheckOptions) => { exitCode = await check(options); });

  try {
    const from = /(?:^|[/\\])node(?:\.exe)?$/i.test(argv[0] ?? "") ? "node" : "user";
    await program.parseAsync(argv, { from });
    return exitCode;
  } catch (error) {
    if (error instanceof CommanderError) return error.exitCode;
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  process.exitCode = await runCli(process.argv.slice(2));
}
