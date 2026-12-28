import { appendFileSync, realpathSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { generateEvidenceHtml, generatePrCommentMarkdown, generateSarifReport } from "./evidence";
import { parseRoutes, parseStandard, runAudit } from "./runner";

export async function runAction(env: NodeJS.ProcessEnv = process.env): Promise<number> {
  try {
    const baseUrl = env.INPUT_URL?.trim();
    if (!baseUrl) throw new Error("The url input is required.");
    const report = await runAudit({
      baseUrl,
      routes: parseRoutes(env.INPUT_ROUTES ?? "/"),
      standard: parseStandard(env.INPUT_STANDARD?.trim() || "wcag22aa"),
      workspaceDir: env.GITHUB_WORKSPACE || process.cwd(),
      baselinePath: env.INPUT_BASELINE?.trim(),
    });
    const htmlOut = env.INPUT_HTML_OUT?.trim();
    const sarifOut = env.INPUT_SARIF_OUT?.trim();
    if (htmlOut) writeFileSync(htmlOut, generateEvidenceHtml(report));
    if (sarifOut) writeFileSync(sarifOut, `${JSON.stringify(generateSarifReport(report), null, 2)}\n`);
    const summary = generatePrCommentMarkdown(report);
    if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `${summary}\n`);
    else console.log(summary);
    return (report.diff?.newViolations.length ?? report.violations.length) > 0 ? 1 : 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  process.exitCode = await runAction();
}
