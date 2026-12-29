import { Result, NodeResult } from 'axe-core';

type ImpactLevel = "critical" | "serious" | "moderate" | "minor";
type A11yStandard = "wcag21aa" | "wcag22aa" | "en301549";
interface ComponentSourceRef {
    componentName?: string;
    filePath?: string;
    line?: number;
    testId?: string;
    matchedBy: "sourcemap" | "data-component" | "data-testid" | "selector";
}
interface A11yViolation {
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
interface TargetBox {
    selector: string;
    tagName: string;
    html: string;
    width: number;
    height: number;
    isInlineTextLink?: boolean;
    testId?: string;
    componentAttr?: string;
}
interface FocusObscuredSample {
    selector: string;
    html: string;
    elementRect: {
        top: number;
        bottom: number;
        left: number;
        right: number;
    };
    obscuringRects: Array<{
        selector: string;
        top: number;
        bottom: number;
        left: number;
        right: number;
    }>;
    testId?: string;
    componentAttr?: string;
}
interface RouteHelpSnapshot {
    route: string;
    helpControls: Array<{
        label: string;
        selector: string;
        orderIndex: number;
    }>;
}
interface AuthControlSample {
    selector: string;
    html: string;
    type: string;
    blocksPaste: boolean;
    hasAutocomplete: boolean;
    hasCognitiveTestOnly: boolean;
    testId?: string;
    componentAttr?: string;
}
interface BaselineEntry {
    fingerprint: string;
    ruleId: string;
    route: string;
    selector: string;
    wcagCriterion: string;
    recordedAt: string;
}
interface A11yBaseline {
    schemaVersion: "1.0";
    standard: A11yStandard;
    generatedAt: string;
    entries: BaselineEntry[];
}
interface BaselineDiffResult {
    newViolations: A11yViolation[];
    existingViolations: A11yViolation[];
    fixedEntries: BaselineEntry[];
}
interface AuditRunReport {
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

declare function createBaseline(violations: A11yViolation[], standard: A11yStandard): A11yBaseline;
declare function readBaseline(filePath: string): A11yBaseline;
declare function writeBaseline(filePath: string, baseline: A11yBaseline): void;
declare function diffAgainstBaseline(violations: A11yViolation[], baseline: A11yBaseline): BaselineDiffResult;

declare const AUTOMATED_COVERAGE_DISCLAIMER: {
    readonly automatedCoveragePercent: 57;
    readonly automatedCriteriaCount: 16;
    readonly totalCriteriaCount: 50;
};
declare const MANUAL_WCAG22_CHECKLIST: ReadonlyArray<{
    criterion: string;
    en301549: string;
    title: string;
    verificationMethod: string;
}>;
declare function generateEvidenceHtml(report: AuditRunReport): string;
declare function generateVpatEn301549Markdown(report: AuditRunReport, productName: string): string;
declare function generateSarifReport(report: AuditRunReport): Record<string, unknown>;
declare function generatePrCommentMarkdown(report: AuditRunReport): string;

declare function computeViolationFingerprint(ruleId: string, route: string, selector: string): string;

type SourceHint = {
    componentName: string;
    filePath: string;
    line?: number;
};
declare function resolveComponentSource(input: {
    selector: string;
    htmlSnippet: string;
    testId?: string;
    componentAttr?: string;
    sourcemapHints?: Record<string, SourceHint>;
}): ComponentSourceRef;
declare function scanWorkspaceComponentIndex(rootDir: string): Record<string, {
    componentName: string;
    filePath: string;
    line: number;
}>;

declare function evaluateTargetSize(route: string, targets: TargetBox[]): A11yViolation[];
declare function evaluateFocusNotObscured(route: string, samples: FocusObscuredSample[]): A11yViolation[];
declare function evaluateConsistentHelp(snapshots: RouteHelpSnapshot[]): A11yViolation[];
declare function evaluateAccessibleAuth(route: string, controls: AuthControlSample[]): A11yViolation[];
declare function evaluateStaticHtmlAndJsx(source: string, filePath: string, route?: string): A11yViolation[];

type AxeViolation = Pick<Result, "id" | "impact" | "tags" | "help" | "helpUrl"> & {
    nodes: Array<Pick<NodeResult, "target" | "html" | "impact" | "failureSummary">>;
};
interface RouteAuditRequest {
    baseUrl: string;
    route: string;
    standard: A11yStandard;
    timeoutMs?: number;
}
interface RouteAuditSnapshot {
    axeViolations: AxeViolation[];
    targets: TargetBox[];
    focusSamples: FocusObscuredSample[];
    helpSnapshot: RouteHelpSnapshot;
    authControls: AuthControlSample[];
}
interface RouteAuditDriver {
    auditRoute(request: RouteAuditRequest): Promise<RouteAuditSnapshot>;
    close?(): Promise<void>;
}
interface AuditOptions extends Omit<RouteAuditRequest, "route"> {
    routes: string[];
    workspaceDir?: string;
    baselinePath?: string;
    driver?: RouteAuditDriver;
}
declare function resolveChromiumExecutablePath(): string | undefined;
declare class PlaywrightAuditDriver implements RouteAuditDriver {
    private browser?;
    auditRoute({ baseUrl, route, standard, timeoutMs }: RouteAuditRequest): Promise<RouteAuditSnapshot>;
    close(): Promise<void>;
}
declare function runAudit({ baseUrl, routes, standard, workspaceDir, baselinePath, driver, timeoutMs, }: AuditOptions): Promise<AuditRunReport>;

export { type A11yBaseline, type A11yStandard, type A11yViolation, AUTOMATED_COVERAGE_DISCLAIMER, type AuditOptions, type AuditRunReport, type AuthControlSample, type BaselineDiffResult, type BaselineEntry, type ComponentSourceRef, type FocusObscuredSample, type ImpactLevel, MANUAL_WCAG22_CHECKLIST, PlaywrightAuditDriver, type RouteAuditDriver, type RouteAuditRequest, type RouteAuditSnapshot, type RouteHelpSnapshot, type TargetBox, computeViolationFingerprint, createBaseline, diffAgainstBaseline, evaluateAccessibleAuth, evaluateConsistentHelp, evaluateFocusNotObscured, evaluateStaticHtmlAndJsx, evaluateTargetSize, generateEvidenceHtml, generatePrCommentMarkdown, generateSarifReport, generateVpatEn301549Markdown, readBaseline, resolveChromiumExecutablePath, resolveComponentSource, runAudit, scanWorkspaceComponentIndex, writeBaseline };
