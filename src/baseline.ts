import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type {
  A11yBaseline,
  A11yStandard,
  A11yViolation,
  BaselineDiffResult,
  BaselineEntry,
} from "./types";

export function createBaseline(violations: A11yViolation[], standard: A11yStandard): A11yBaseline {
  const generatedAt = new Date().toISOString();
  const entries = new Map<string, BaselineEntry>();
  for (const { fingerprint, ruleId, route, selector, wcagCriterion } of violations) {
    if (entries.has(fingerprint)) continue;
    entries.set(fingerprint, { fingerprint, ruleId, route, selector, wcagCriterion, recordedAt: generatedAt });
  }
  return { schemaVersion: "1.0", standard, generatedAt, entries: [...entries.values()] };
}

function isBaselineEntry(value: unknown): value is BaselineEntry {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Partial<BaselineEntry>;
  return typeof entry.fingerprint === "string" && entry.fingerprint.length > 0
    && typeof entry.ruleId === "string"
    && typeof entry.route === "string"
    && typeof entry.selector === "string"
    && typeof entry.wcagCriterion === "string"
    && typeof entry.recordedAt === "string";
}

function isBaseline(value: unknown): value is A11yBaseline {
  if (typeof value !== "object" || value === null) return false;
  const { schemaVersion, standard, generatedAt, entries } = value as Partial<A11yBaseline>;
  return schemaVersion === "1.0"
    && (standard === "wcag21aa" || standard === "wcag22aa" || standard === "en301549")
    && typeof generatedAt === "string"
    && Array.isArray(entries)
    && entries.every(isBaselineEntry);
}

export function readBaseline(filePath: string): A11yBaseline {
  const baseline: unknown = JSON.parse(readFileSync(filePath, "utf8"));
  if (!isBaseline(baseline)) {
    throw new Error(`Invalid accessibility baseline at ${filePath}`);
  }
  return baseline;
}

export function writeBaseline(filePath: string, baseline: A11yBaseline): void {
  const directory = mkdtempSync(join(dirname(filePath), ".a11y-baseline-"));
  try {
    const pendingFile = join(directory, "baseline.json");
    writeFileSync(pendingFile, `${JSON.stringify(baseline, null, 2)}\n`, "utf8");
    renameSync(pendingFile, filePath);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

export function diffAgainstBaseline(violations: A11yViolation[], baseline: A11yBaseline): BaselineDiffResult {
  const tracked = new Set(baseline.entries.map(({ fingerprint }) => fingerprint));
  const current = new Set<string>();
  const newViolations: A11yViolation[] = [];
  const existingViolations: A11yViolation[] = [];
  for (const violation of violations) {
    current.add(violation.fingerprint);
    const group = tracked.has(violation.fingerprint) ? existingViolations : newViolations;
    group.push(violation);
  }
  const fixedEntries = baseline.entries.filter(({ fingerprint }) => !current.has(fingerprint));
  return { newViolations, existingViolations, fixedEntries };
}
