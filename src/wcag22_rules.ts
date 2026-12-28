import {
  getLiteralMarkupAttribute,
  markupHandlerCalls,
  resolveComponentSource,
  scanMarkupOpeningTags,
} from "./component_mapper";
import { computeViolationFingerprint } from "./fingerprint";
import type {
  A11yViolation,
  AuthControlSample,
  ComponentSourceRef,
  FocusObscuredSample,
  RouteHelpSnapshot,
  TargetBox,
} from "./types";

type Rule = Pick<A11yViolation, "ruleId" | "wcagCriterion" | "en301549Clause" | "impact" | "helpUrl">;

const targetSizeRule: Rule = {
  ruleId: "wcag22-target-size",
  wcagCriterion: "2.5.8",
  en301549Clause: "9.2.5.8",
  impact: "moderate",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html",
};

const focusNotObscuredRule: Rule = {
  ruleId: "wcag22-focus-not-obscured",
  wcagCriterion: "2.4.11",
  en301549Clause: "9.2.4.11",
  impact: "serious",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html",
};

const consistentHelpRule: Rule = {
  ruleId: "wcag22-consistent-help",
  wcagCriterion: "3.2.6",
  en301549Clause: "9.3.2.6",
  impact: "moderate",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/consistent-help.html",
};

const accessibleAuthRule: Rule = {
  ruleId: "wcag22-accessible-auth",
  wcagCriterion: "3.3.8",
  en301549Clause: "9.3.3.8",
  impact: "serious",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html",
};

const imageAltRule: Rule = {
  ruleId: "image-alt",
  wcagCriterion: "1.1.1",
  en301549Clause: "9.1.1.1",
  impact: "serious",
  helpUrl: "https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html",
};

const minimumTargetSize = 24;

function isSmallTarget(width?: number, height?: number): boolean {
  return (width !== undefined && width < minimumTargetSize)
    || (height !== undefined && height < minimumTargetSize);
}

function createViolation(
  rule: Rule,
  route: string,
  sample: { selector: string; html: string; testId?: string; componentAttr?: string },
  message: string,
  source: A11yViolation["source"] = "wcag22-custom",
): A11yViolation & { component: ComponentSourceRef } {
  const { selector, html, testId, componentAttr } = sample;
  return {
    ...rule,
    fingerprint: computeViolationFingerprint(rule.ruleId, route, selector),
    source,
    route,
    selector,
    htmlSnippet: html,
    message,
    component: resolveComponentSource({ selector, htmlSnippet: html, testId, componentAttr }),
  };
}

export function evaluateTargetSize(route: string, targets: TargetBox[]): A11yViolation[] {
  return targets
    .filter(({ width, height, isInlineTextLink }) => !isInlineTextLink && isSmallTarget(width, height))
    .map((target) => createViolation(targetSizeRule, route, target,
      `Interactive target measures ${target.width} × ${target.height} CSS pixels. Use at least 24 × 24 CSS pixels.`));
}

function obscuredFraction({ elementRect, obscuringRects }: FocusObscuredSample): number {
  if (elementRect.right <= elementRect.left || elementRect.bottom <= elementRect.top) return 0;
  const elementArea = (elementRect.right - elementRect.left) * (elementRect.bottom - elementRect.top);

  const intersections = obscuringRects.map((rect) => ({
    left: Math.max(rect.left, elementRect.left),
    right: Math.min(rect.right, elementRect.right),
    top: Math.max(rect.top, elementRect.top),
    bottom: Math.min(rect.bottom, elementRect.bottom),
  })).filter((rect) => rect.left < rect.right && rect.top < rect.bottom);

  // Measure the union in vertical strips so overlapping overlays count once.
  const edges = Array.from(new Set(intersections.flatMap(({ left, right }) => [left, right])))
    .sort((a, b) => a - b);
  let area = 0;
  for (let i = 1; i < edges.length; i++) {
    const left = edges[i - 1]!;
    const right = edges[i]!;
    const intervals = intersections.filter((rect) => rect.left <= left && rect.right >= right)
      .sort((a, b) => a.top - b.top);
    let bottom = elementRect.top;
    for (const interval of intervals) {
      area += (right - left) * Math.max(0, interval.bottom - Math.max(bottom, interval.top));
      bottom = Math.max(bottom, interval.bottom);
    }
  }
  return area / elementArea;
}

export function evaluateFocusNotObscured(route: string, samples: FocusObscuredSample[]): A11yViolation[] {
  return samples.flatMap((sample) => {
    const fraction = obscuredFraction(sample);
    return fraction >= 0.5
      ? [createViolation(focusNotObscuredRule, route, sample,
        `Fixed or sticky content obscures ${Math.round(fraction * 100)}% of the focused element.`)]
      : [];
  });
}

export function evaluateConsistentHelp(snapshots: RouteHelpSnapshot[]): A11yViolation[] {
  const referenceOrder = new Map<string, { first: string; route: string }>();
  const violations: A11yViolation[] = [];

  for (const { route, helpControls } of snapshots) {
    const seenLabels = new Set<string>();
    const controls = [...helpControls].sort((a, b) => a.orderIndex - b.orderIndex)
      .flatMap((control) => {
        const key = control.label.trim().replace(/\s+/g, " ").toLowerCase();
        if (!key || seenLabels.has(key)) return [];
        seenLabels.add(key);
        return [{ ...control, key }];
      });
    const reportedSelectors = new Set<string>();
    for (const [i, first] of controls.entries()) {
      for (const second of controls.slice(i + 1)) {
        if (second.orderIndex === first.orderIndex) continue;
        const key = JSON.stringify([first.key, second.key].sort());
        const reference = referenceOrder.get(key);
        if (!reference) {
          referenceOrder.set(key, { first: first.key, route });
        } else if (reference.route !== route && reference.first !== first.key && !reportedSelectors.has(first.selector)) {
          violations.push(createViolation(consistentHelpRule, route, { selector: first.selector, html: "" },
            `“${first.label}” appears before “${second.label}” here and after it on ${reference.route}.`));
          reportedSelectors.add(first.selector);
        }
      }
    }
  }
  return violations;
}

export function evaluateAccessibleAuth(route: string, controls: AuthControlSample[]): A11yViolation[] {
  return controls.flatMap((control) => {
    const problems: string[] = [];
    if (control.blocksPaste) problems.push("blocks paste");
    if (!control.hasAutocomplete) problems.push("omits autocomplete");
    if (control.hasCognitiveTestOnly) problems.push("requires a cognitive test without an alternative");
    if (!problems.length) return [];
    return [createViolation(accessibleAuthRule, route, control,
      `Authentication control ${problems.join(", ")}.`)];
  });
}

type MarkupTag = ReturnType<typeof scanMarkupOpeningTags>[number];

function explicitButtonSize(tag: MarkupTag): { width?: number; height?: number } {
  const dimensions: { width?: number; height?: number } = {};
  const classes = getLiteralMarkupAttribute(tag, "className") ?? getLiteralMarkupAttribute(tag, "class");
  for (const token of classes?.split(/\s+/) ?? []) {
    const match = /^(w|h|size)-(\d+(?:\.\d+)?|\[(\d+(?:\.\d+)?)px\])$/.exec(token);
    if (!match) continue;
    const pixels = match[3] === undefined ? Number(match[2]) * 4 : Number(match[3]);
    if (match[1] !== "h") dimensions.width = pixels;
    if (match[1] !== "w") dimensions.height = pixels;
  }

  const style = getLiteralMarkupAttribute(tag, "style");
  if (style !== undefined) {
    for (const declaration of style.split(";")) {
      const property = /^\s*(width|height)\s*:\s*(.*?)\s*$/i.exec(declaration);
      if (!property) continue;
      const length = /^(\d+(?:\.\d+)?)px(?:\s*!important)?$/i.exec(property[2]!);
      dimensions[property[1]!.toLowerCase() as "width" | "height"] = length ? Number(length[1]) : undefined;
    }
  } else {
    const expression = tag.attributes.get("style")?.value;
    if (expression) {
      for (const match of expression.matchAll(/(?:^|[{,])\s*["']?(width|height)["']?\s*:\s*([^,}]+)/g)) {
        const length = /^(?:(\d+(?:\.\d+)?)|["'](\d+(?:\.\d+)?)px["'])\s*$/.exec(match[2]!);
        dimensions[match[1] as "width" | "height"] = length ? Number(length[1] ?? length[2]) : undefined;
      }
    }
  }
  return dimensions;
}

function selectorForTag(tag: MarkupTag, parentSelector: string | undefined, index: number, jsx: boolean): string {
  const id = getLiteralMarkupAttribute(tag, "id");
  if (id && /^[a-z_][\w-]*$/i.test(id)) return `#${id}`;
  const testId = getLiteralMarkupAttribute(tag, "data-testid");
  if (testId) {
    const escaped = testId.replace(/["\\\n\r\f]/g, (char) => `\\${char.codePointAt(0)!.toString(16)} `);
    return `[data-testid="${escaped}"]`;
  }
  const selector = `${jsx ? tag.name : tag.name.toLowerCase()}:nth-of-type(${index})`;
  return parentSelector ? `${parentSelector} > ${selector}` : selector;
}

export function evaluateStaticHtmlAndJsx(source: string, filePath: string, route = filePath): A11yViolation[] {
  const jsx = /\.(?:[jt]sx|[cm]?js)$/i.test(filePath);
  const tags = scanMarkupOpeningTags(source, jsx);
  const violations: A11yViolation[] = [];
  const selectors = new Map<MarkupTag, string>();
  const componentNames = new Map<MarkupTag, string>();
  const siblingCounts = new Map<string, number>();

  for (const tag of tags) {
    const name = jsx ? tag.name : tag.name.toLowerCase();
    const siblingKey = `${tag.parent?.start ?? -1}:${name}`;
    const index = (siblingCounts.get(siblingKey) ?? 0) + 1;
    siblingCounts.set(siblingKey, index);
    const selector = selectorForTag(tag, tag.parent && selectors.get(tag.parent), index, jsx);
    selectors.set(tag, selector);
    const componentAttr = getLiteralMarkupAttribute(tag, "data-component")
      || (tag.parent && componentNames.get(tag.parent));
    if (componentAttr) componentNames.set(tag, componentAttr);

    let rule: Rule;
    let message: string;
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
    } else if (name === "input" && inputType === "password"
      && markupHandlerCalls(tag, jsx ? "onPaste" : "onpaste", "preventDefault")) {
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
