// Helpers for the SPEC tests. They read the source code of the project
// instead of running it: no browser, no server, no database.
//
// Principle: a dynamic value counts as present. Only what can be decided
// from the source code with certainty is reported as a violation.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { expect } from "vitest";

export const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const APP_DIR = path.join(ROOT, "app");
const SOURCE_DIRS = ["app", "lib", "components", "src"];
const SCRIPT_EXTENSIONS = [".tsx", ".ts", ".jsx", ".js", ".mjs"];
const WILDCARD = "\u0000";

/* ------------------------------------------------------------------ */
/* Files                                                                */
/* ------------------------------------------------------------------ */

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const result: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry.startsWith(".")) continue;
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) result.push(...walk(full));
    else result.push(full);
  }
  return result;
}

function isTestFile(file: string): boolean {
  return (
    /\.(test|spec)\.[cm]?[jt]sx?$/.test(file) || file.includes(`${path.sep}__tests__${path.sep}`)
  );
}

/** All script files of the application, without tests and type declarations. */
export function sourceFiles(): string[] {
  return SOURCE_DIRS.flatMap((dir) => walk(path.join(ROOT, dir))).filter(
    (file) =>
      SCRIPT_EXTENSIONS.includes(path.extname(file)) &&
      !isTestFile(file) &&
      !file.endsWith(".d.ts"),
  );
}

/** All CSS files of the application. */
export function cssFiles(): string[] {
  return SOURCE_DIRS.flatMap((dir) => walk(path.join(ROOT, dir))).filter((file) =>
    file.endsWith(".css"),
  );
}

/** Path relative to the project root, for readable messages. */
export function rel(file: string): string {
  return path.relative(ROOT, file).split(path.sep).join("/");
}

export function readText(file: string): string {
  return readFileSync(file, "utf8");
}

const parsed = new Map<string, ts.SourceFile>();

export function parse(file: string): ts.SourceFile {
  const cached = parsed.get(file);
  if (cached) return cached;
  const ext = path.extname(file);
  const kind =
    ext === ".tsx"
      ? ts.ScriptKind.TSX
      : ext === ".jsx"
        ? ts.ScriptKind.JSX
        : ext === ".ts"
          ? ts.ScriptKind.TS
          : ts.ScriptKind.JS;
  const sourceFile = ts.createSourceFile(file, readText(file), ts.ScriptTarget.Latest, true, kind);
  parsed.set(file, sourceFile);
  return sourceFile;
}

function visit(node: ts.Node, callback: (node: ts.Node) => void): void {
  callback(node);
  ts.forEachChild(node, (child) => visit(child, callback));
}

export function lineOf(node: ts.Node): number {
  const sourceFile = node.getSourceFile();
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
}

/* ------------------------------------------------------------------ */
/* Imports                                                              */
/* ------------------------------------------------------------------ */

function resolveImport(from: string, specifier: string): string | undefined {
  let base: string;
  if (specifier.startsWith("@/")) base = path.join(ROOT, specifier.slice(2));
  else if (specifier.startsWith(".")) base = path.resolve(path.dirname(from), specifier);
  else return undefined;

  const candidates = [
    base,
    ...SCRIPT_EXTENSIONS.map((ext) => base + ext),
    ...SCRIPT_EXTENSIONS.map((ext) => path.join(base, `index${ext}`)),
  ];
  return candidates.find(
    (candidate) =>
      existsSync(candidate) &&
      statSync(candidate).isFile() &&
      SCRIPT_EXTENSIONS.includes(path.extname(candidate)),
  );
}

/** Local files a file imports (static imports, re-exports and import()). */
export function importsOf(file: string): string[] {
  const result = new Set<string>();
  visit(parse(file), (node) => {
    let specifier: ts.Expression | undefined;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      specifier = node.moduleSpecifier;
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      specifier = node.arguments[0];
    }
    if (specifier && ts.isStringLiteral(specifier)) {
      const resolved = resolveImport(file, specifier.text);
      if (resolved) result.add(resolved);
    }
  });
  return [...result];
}

/** The files themselves plus everything they import, directly or indirectly. */
export function closure(files: string[]): string[] {
  const seen = new Set<string>();
  const queue = [...files];
  while (queue.length > 0) {
    const file = queue.pop();
    if (file === undefined || seen.has(file)) continue;
    seen.add(file);
    queue.push(...importsOf(file));
  }
  return [...seen];
}

/* ------------------------------------------------------------------ */
/* Routes (Next.js App Router)                                          */
/* ------------------------------------------------------------------ */

export interface RouteSegment {
  kind: "static" | "dynamic" | "catchAll" | "optionalCatchAll";
  value: string;
}

export interface Route {
  url: string;
  file: string;
  type: "page" | "handler";
  segments: RouteSegment[];
}

function toSegment(name: string): RouteSegment {
  if (name.startsWith("[[...")) return { kind: "optionalCatchAll", value: name };
  if (name.startsWith("[...")) return { kind: "catchAll", value: name };
  if (name.startsWith("[")) return { kind: "dynamic", value: name };
  return { kind: "static", value: name };
}

export function routes(): Route[] {
  const result: Route[] = [];
  for (const file of walk(APP_DIR)) {
    if (isTestFile(file)) continue;
    const base = path.basename(file);
    const type = /^page\.[jt]sx?$/.test(base)
      ? "page"
      : /^route\.[jt]s$/.test(base)
        ? "handler"
        : undefined;
    if (!type) continue;

    const dirs = path.relative(APP_DIR, path.dirname(file)).split(path.sep).filter(Boolean);
    if (dirs.some((dir) => dir.startsWith("_"))) continue; // private folder
    const segments = dirs
      .filter((dir) => !(dir.startsWith("(") && dir.endsWith(")")) && !dir.startsWith("@"))
      .map(toSegment);
    const url = `/${segments.map((segment) => segment.value).join("/")}`;
    result.push({ url, file, type, segments });
  }
  return result;
}

export function pages(): Route[] {
  return routes().filter((route) => route.type === "page");
}

export function pageAt(url: string): Route | undefined {
  return pages().find((route) => route.url === url);
}

/** Sport pages (F4): pages below a folder such as sport/, sparten/ or abteilungen/. */
export function sportPages(): Route[] {
  return pages().filter((route) =>
    route.segments.some(
      (segment) =>
        segment.kind === "static" &&
        /^(sport|sportarten|sparten?|abteilung(en)?)$/i.test(segment.value),
    ),
  );
}

/** The page file plus all layouts and templates that wrap it. */
export function frameFiles(page: Route): string[] {
  const files = [page.file];
  let dir = path.dirname(page.file);
  while (dir.startsWith(APP_DIR)) {
    for (const name of ["layout", "template"]) {
      for (const ext of SCRIPT_EXTENSIONS) {
        const candidate = path.join(dir, `${name}${ext}`);
        if (existsSync(candidate)) files.push(candidate);
      }
    }
    if (dir === APP_DIR) break;
    dir = path.dirname(dir);
  }
  return files;
}

/** Everything a visitor of this page gets: page, layouts and their imports. */
export function pageClosure(page: Route): string[] {
  return closure(frameFiles(page));
}

/**
 * The content of a page without the frame that all pages share (top bar,
 * footer, sponsors). Used for checks of what a single page says.
 */
export function pageContentFiles(page: Route): string[] {
  const shared = pages()
    .map((other) => new Set(pageClosure(other)))
    .reduce((common, next) => new Set([...common].filter((file) => next.has(file))));
  return pageClosure(page).filter((file) => file === page.file || !shared.has(file));
}

/* ------------------------------------------------------------------ */
/* Links                                                                */
/* ------------------------------------------------------------------ */

export interface Link {
  file: string;
  line: number;
  raw: string;
  /** Path segments; a segment containing a dynamic part is WILDCARD. */
  pattern: string[];
}

function stringValue(expression: ts.Expression | undefined): string | undefined {
  if (!expression) return undefined;
  if (ts.isParenthesizedExpression(expression)) return stringValue(expression.expression);
  if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression)) {
    return expression.text;
  }
  if (ts.isTemplateExpression(expression)) {
    return (
      expression.head.text +
      expression.templateSpans.map((span) => WILDCARD + span.literal.text).join("")
    );
  }
  return undefined;
}

function initializerValue(initializer: ts.JsxAttributeValue | undefined): string | undefined {
  if (!initializer) return undefined;
  if (ts.isStringLiteral(initializer)) return initializer.text;
  if (ts.isJsxExpression(initializer)) return stringValue(initializer.expression);
  return undefined;
}

function propertyName(name: ts.PropertyName): string | undefined {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name)) return name.text;
  return undefined;
}

function toPattern(value: string): string[] | undefined {
  if (!value.startsWith("/") || value.startsWith("//")) return undefined;
  const pathPart = value.split(/[?#]/)[0] ?? "";
  return pathPart
    .split("/")
    .filter(Boolean)
    .map((segment) => {
      if (segment.includes(WILDCARD)) return WILDCARD;
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    });
}

/**
 * Internal links of a file: href attributes and href properties (e.g. in
 * menu arrays) whose value starts with "/". Links built from variables only
 * cannot be checked and are ignored.
 */
export function internalLinks(file: string): Link[] {
  const result: Link[] = [];
  visit(parse(file), (node) => {
    let value: string | undefined;
    if (ts.isJsxAttribute(node) && node.name.getText() === "href") {
      value = initializerValue(node.initializer);
    } else if (ts.isPropertyAssignment(node) && propertyName(node.name) === "href") {
      value = stringValue(node.initializer);
    }
    if (value === undefined) return;
    const pattern = toPattern(value);
    if (!pattern) return;
    result.push({ file, line: lineOf(node), raw: value.split(WILDCARD).join("${…}"), pattern });
  });
  return result;
}

function matchesSegments(pattern: string[], segments: RouteSegment[]): boolean {
  const [segment, ...restSegments] = segments;
  if (segment === undefined) return pattern.length === 0;
  if (segment.kind === "optionalCatchAll") return true;
  if (segment.kind === "catchAll") return pattern.length >= 1;
  const [part, ...restPattern] = pattern;
  if (part === undefined) return false;
  if (segment.kind === "static" && part !== WILDCARD && part !== segment.value) return false;
  return matchesSegments(restPattern, restSegments);
}

export function linkMatchesRoute(link: Link, route: Route): boolean {
  return matchesSegments(link.pattern, route.segments);
}

/** True if a page, a route handler or a file in public/ answers the link. */
export function linkTargetExists(link: Link, allRoutes: Route[] = routes()): boolean {
  if (allRoutes.some((route) => linkMatchesRoute(link, route))) return true;
  if (link.pattern.includes(WILDCARD) || link.pattern.length === 0) return false;
  const publicFile = path.join(ROOT, "public", ...link.pattern);
  return existsSync(publicFile) && statSync(publicFile).isFile();
}

/* ------------------------------------------------------------------ */
/* JSX and text                                                         */
/* ------------------------------------------------------------------ */

export type JsxTag = ts.JsxOpeningElement | ts.JsxSelfClosingElement;

/** All JSX elements with one of the given tag names, e.g. "header", "Image". */
export function jsxTags(file: string, names: string[]): JsxTag[] {
  const result: JsxTag[] = [];
  visit(parse(file), (node) => {
    if (
      (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
      names.includes(node.tagName.getText())
    ) {
      result.push(node);
    }
  });
  return result;
}

export function attribute(tag: JsxTag, name: string): ts.JsxAttribute | undefined {
  return tag.attributes.properties.find(
    (property): property is ts.JsxAttribute =>
      ts.isJsxAttribute(property) && property.name.getText() === name,
  );
}

/** Literal value of an attribute, undefined if it is missing or dynamic. */
export function literalAttribute(tag: JsxTag, name: string): string | undefined {
  const found = attribute(tag, name);
  if (!found) return undefined;
  if (!found.initializer) return "true";
  const value = initializerValue(found.initializer);
  return value === undefined || value.includes(WILDCARD) ? undefined : value;
}

/** Source text of the whole element, including its children. */
export function elementText(tag: JsxTag): string {
  return ts.isJsxOpeningElement(tag) ? tag.parent.getText() : tag.getText();
}

export function hasJsx(file: string): boolean {
  let found = false;
  visit(parse(file), (node) => {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node)) {
      found = true;
    }
  });
  return found;
}

// Attributes whose value visitors see or hear. Values of all other attributes
// (id, className, href, ...) are not text.
const TEXT_ATTRIBUTES = ["alt", "title", "aria-label", "placeholder", "label", "value"];

function insideTechnicalAttribute(node: ts.Node): boolean {
  for (let current = node.parent; current; current = current.parent) {
    if (ts.isJsxAttribute(current)) return !TEXT_ATTRIBUTES.includes(current.name.getText());
    if (ts.isJsxElement(current) || ts.isJsxSelfClosingElement(current)) return false;
  }
  return false;
}

/**
 * All texts a file can show: JSX text, string literals and text attributes
 * such as alt. Used for presence checks such as "the privacy policy says it
 * is a draft".
 */
export function texts(files: string[]): string {
  const parts: string[] = [];
  for (const file of files) {
    visit(parse(file), (node) => {
      if (insideTechnicalAttribute(node)) return;
      if (ts.isJsxText(node)) parts.push(node.text);
      else if (
        (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) &&
        !ts.isImportDeclaration(node.parent) &&
        !ts.isExportDeclaration(node.parent)
      ) {
        parts.push(node.text);
      } else if (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
        parts.push(node.text);
      }
    });
  }
  return parts.join(" ").replace(/\s+/g, " ");
}

/** Files of the list that contain a JSX element with this tag name. */
export function filesWithTag(files: string[], name: string): string[] {
  return files.filter((file) => jsxTags(file, [name]).length > 0);
}

/* ------------------------------------------------------------------ */
/* Assertions                                                           */
/* ------------------------------------------------------------------ */

/** Fails with the full list of violations, so the cause is clear at once. */
export function expectNone(violations: string[], message: string): void {
  const list = violations.map((violation) => `\n  - ${violation}`).join("");
  expect(violations, `${message}${list}`).toEqual([]);
}
