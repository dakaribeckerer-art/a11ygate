export type ImpactLevel = "critical" | "serious" | "moderate" | "minor";

export type A11yStandard = "wcag21aa" | "wcag22aa" | "en301549";

export interface ComponentSourceRef {
  componentName?: string;
  filePath?: string;
  line?: number;
  testId?: string;
  matchedBy: "sourcemap" | "data-component" | "data-testid" | "selector";
}

export interface A11yViolation {
  fingerprint: string;
  ruleId: string;
  source: "axe-core" | "wcag22-custom" | "static-jsx";
  wcagCriterion: string;
  en301549Clause: string;
  impact: ImpactLevel;
  route: string;
  selector: string;
  htmlSnippet: string;
  message: string;
  helpUrl: string;
  component?: ComponentSourceRef;
}

export interface TargetBox {
  selector: string;
  tagName: string;
  html: string;
  width: number;
  height: number;
  isInlineTextLink?: boolean;
  testId?: string;
  componentAttr?: string;
}

export interface FocusObscuredSample {
  selector: string;
  html: string;
  elementRect: { top: number; bottom: number; left: number; right: number };
  obscuringRects: Array<{ selector: string; top: number; bottom: number; left: number; right: number }>;
  testId?: string;
  componentAttr?: string;
}

export interface RouteHelpSnapshot {
  route: string;
  helpControls: Array<{ label: string; selector: string; orderIndex: number }>;
}

export interface AuthControlSample {
  selector: string;
  html: string;
  type: string;
  blocksPaste: boolean;
  hasAutocomplete: boolean;
  hasCognitiveTestOnly: boolean;
  testId?: string;
  componentAttr?: string;
}

export interface BaselineEntry {
  fingerprint: string;
  ruleId: string;
  route: string;
  selector: string;
  wcagCriterion: string;
  recordedAt: string;
}

export interface A11yBaseline {
  schemaVersion: "1.0";
  standard: A11yStandard;
  generatedAt: string;
  entries: BaselineEntry[];
}

export interface BaselineDiffResult {
  newViolations: A11yViolation[];
  existingViolations: A11yViolation[];
  fixedEntries: BaselineEntry[];
}

export interface AuditRunReport {
  toolVersion: string;
  timestampUtc: string;
  standard: A11yStandard;
  baseUrl: string;
  routes: string[];
  automatedCoveragePercent: number;
  automatedCriteriaCount: number;
  totalCriteriaCount: number;
  violations: A11yViolation[];
  diff?: BaselineDiffResult;
}
