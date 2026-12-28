import { readdirSync, readFileSync } from "node:fs";
import { basename, extname, join, relative, sep } from "node:path";
import type { ComponentSourceRef } from "./types";

interface MarkupAttribute {
  value: string;
  offset: number;
  expression: boolean;
}

interface MarkupTag {
  name: string;
  start: number;
  end: number;
  parent?: MarkupTag;
  selfClosing: boolean;
  attributes: Map<string, MarkupAttribute>;
  hasText: boolean;
}

const openingTag = /<([a-z][\w.:-]*)(?=[\s/>])/iy;
const closingTag = /<\/([a-z][\w.:-]*)\s*>/iy;
const attributeName = /[^\s=/>"'{}<]+/y;
const voidTags = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));
const ignoredDirectories = new Set([".git", ".next", "node_modules", "dist", "coverage"]);

function skipWhitespace(source: string, start: number): number {
  while (start < source.length && /\s/.test(source[start]!)) start++;
  return start;
}

function afterDelimiter(source: string, delimiter: string, start: number): number {
  const end = source.indexOf(delimiter, start);
  return end === -1 ? source.length : end + delimiter.length;
}

function afterQuote(source: string, start: number, escaped: boolean): number {
  for (let cursor = start + 1; cursor < source.length; cursor++) {
    if (escaped && source[cursor] === "\\") cursor++;
    else if (source[cursor] === source[start]) return cursor + 1;
  }
  return source.length;
}

function skipCodeToken(source: string, start: number): number {
  const char = source[start];
  if (char === '"' || char === "'" || char === "`") return afterQuote(source, start, true);
  if (source.startsWith("//", start)) return afterDelimiter(source, "\n", start + 2);
  if (source.startsWith("/*", start)) return afterDelimiter(source, "*/", start + 2);
  return start;
}

function afterExpression(source: string, start: number): number {
  let depth = 1;
  for (let cursor = start + 1; cursor < source.length;) {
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

function literalExpression(value: string): string | undefined {
  const literal = value.trim();
  if (!/^["'`]/.test(literal) || afterQuote(literal, 0, true) !== literal.length) return undefined;
  if (literal.length < 2 || literal[0] !== literal.at(-1)) return undefined;
  if (literal.startsWith("`") && literal.includes("${")) return undefined;
  return literal.slice(1, -1).replace(/\\(["'`\\])/g, "$1");
}

function readOpeningTag(source: string, start: number, jsx: boolean): MarkupTag | undefined {
  openingTag.lastIndex = start;
  const name = openingTag.exec(source)?.[1];
  if (!name) return undefined;

  const attributes = new Map<string, MarkupAttribute>();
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
    if (!attribute) return undefined;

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
        if (!unquoted) return undefined;
        value = unquoted;
        cursor += unquoted.length;
      } else {
        return undefined;
      }
    }
    attributes.set(jsx ? attribute : attribute.toLowerCase(), { value, offset, expression });
  }
  return undefined;
}

export function getLiteralMarkupAttribute(tag: MarkupTag, name: string): string | undefined {
  const attribute = tag.attributes.get(name);
  return attribute?.expression ? literalExpression(attribute.value) : attribute?.value;
}

export function markupHandlerCalls(tag: MarkupTag, attributeName: string, method: string): boolean {
  const handler = tag.attributes.get(attributeName)?.value ?? "";
  const call = /\.\s*([\w$]+)\s*(?:\?\.)?\s*\(/y;
  for (let cursor = 0; cursor < handler.length;) {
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

export function scanMarkupOpeningTags(source: string, jsx: boolean): MarkupTag[] {
  const tags: MarkupTag[] = [];

  function scanCode(start: number, end: number, parent?: MarkupTag): void {
    for (let cursor = start; cursor < end;) {
      const next = skipCodeToken(source, cursor);
      if (next > cursor) cursor = next;
      else if (source[cursor] === "<") cursor = scanElement(cursor, end, parent);
      else cursor++;
    }
  }

  function scanElement(start: number, end: number, parent?: MarkupTag): number {
    if (jsx && source.startsWith("<>", start)) return scanChildren(start + 2, end, parent, "");

    const tag = readOpeningTag(source, start, jsx);
    if (!tag) return start + 1;
    const name = jsx ? tag.name : tag.name.toLowerCase();
    const isVoid = voidTags.has(name);
    // A JSX type argument can look like an opening tag.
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

  function scanChildren(start: number, end: number, parent?: MarkupTag, name?: string): number {
    for (let cursor = start; cursor < end;) {
      if (source.startsWith("<!--", cursor)) {
        cursor = afterDelimiter(source, "-->", cursor + 4);
      } else if (name === "" && source.startsWith("</>", cursor)) {
        return cursor + 3;
      } else if (source.startsWith("</", cursor)) {
        closingTag.lastIndex = cursor;
        const closingName = closingTag.exec(source)?.[1];
        if (!closingName) return cursor + 1;
        if (name === (jsx ? closingName : closingName.toLowerCase())) return closingTag.lastIndex;
        if (name !== undefined) return cursor;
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
        if (parent && /\S/.test(source[cursor]!)) parent.hasText = true;
        cursor++;
      }
    }
    return end;
  }

  if (jsx) scanCode(0, source.length);
  else scanChildren(0, source.length);
  return tags;
}

type SourceHint = { componentName: string; filePath: string; line?: number };

export function resolveComponentSource(input: {
  selector: string;
  htmlSnippet: string;
  testId?: string;
  componentAttr?: string;
  sourcemapHints?: Record<string, SourceHint>;
}): ComponentSourceRef {
  const snippet = scanMarkupOpeningTags(input.htmlSnippet, false)[0];
  const snippetAttribute = (name: string) => snippet && getLiteralMarkupAttribute(snippet, name);
  const selectorAttribute = (name: string) => {
    const match = new RegExp(`\\[\\s*${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s\\]]+))`, "i")
      .exec(input.selector);
    return match?.[1] ?? match?.[2] ?? match?.[3];
  };

  const testId = input.testId || snippetAttribute("data-testid") || selectorAttribute("data-testid");
  const componentName = input.componentAttr || snippetAttribute("data-component") || selectorAttribute("data-component");
  const hints = input.sourcemapHints;
  for (const key of [input.selector, testId, componentName]) {
    const hint = key && hints && Object.hasOwn(hints, key) ? hints[key] : undefined;
    if (hint) return { ...hint, ...(testId ? { testId } : {}), matchedBy: "sourcemap" };
  }

  const sourceFile = snippetAttribute("data-source-file") || selectorAttribute("data-source-file");
  if (componentName || sourceFile) {
    const location = /^(.*?):(\d+)(?::\d+)?$/.exec(sourceFile ?? "");
    const filePath = location?.[1] ?? sourceFile;
    const line = Number(snippetAttribute("data-source-line") || location?.[2]);
    return {
      ...(componentName ? { componentName } : {}),
      ...(filePath ? { filePath } : {}),
      ...(Number.isSafeInteger(line) && line > 0 ? { line } : {}),
      ...(testId ? { testId } : {}),
      matchedBy: "data-component",
    };
  }
  if (testId) return { testId, matchedBy: "data-testid" };

  const target = input.selector.replace(/\[[^\]]*\]/g, "").trim().split(/[\s>+~]+/).at(-1) ?? "";
  const selectorName = /[#.]([\w-]+)/.exec(target)?.[1] ?? /^[a-z][\w-]*/i.exec(target)?.[0];
  return { ...(selectorName ? { componentName: selectorName } : {}), matchedBy: "selector" };
}

export function scanWorkspaceComponentIndex(
  rootDir: string,
): Record<string, { componentName: string; filePath: string; line: number }> {
  const index = new Map<string, SourceHint & { line: number }>();

  function visit(directory: string): void {
    const entries = readdirSync(directory, { withFileTypes: true })
      .sort((a, b) => a.name < b.name ? -1 : a.name === b.name ? 0 : 1);
    for (const entry of entries) {
      const path = join(directory, entry.name);
      if (entry.isDirectory() && !ignoredDirectories.has(entry.name)) visit(path);
      if (!entry.isFile() || !/\.[jt]sx$/i.test(entry.name)) continue;

      const source = readFileSync(path, "utf8");
      const filePath = relative(rootDir, path).split(sep).join("/");
      const defaultComponent = /\bexport\s+default\s+(?:(?:async\s+)?function|class)\s+([A-Z]\w*)/.exec(source)?.[1]
        ?? basename(path, extname(path));
      const tags = scanMarkupOpeningTags(source, true);
      const componentNames = new Map<MarkupTag, string>();
      for (const tag of tags) {
        const name = getLiteralMarkupAttribute(tag, "data-component")
          || (tag.parent && componentNames.get(tag.parent))
          || defaultComponent;
        componentNames.set(tag, name);
        for (const attribute of ["data-component", "data-testid"]) {
          const value = getLiteralMarkupAttribute(tag, attribute);
          if (!value || index.has(value)) continue;
          const offset = tag.attributes.get(attribute)!.offset;
          const line = source.slice(0, offset).split(/\r\n|\n|\r/).length;
          index.set(value, { componentName: name, filePath, line });
        }
      }
    }
  }

  visit(rootDir);
  return Object.fromEntries(index);
}
