import { describe, expect, it } from "vitest";
import ts from "typescript";
import {
  attribute,
  jsxTags,
  lineOf,
  readText,
  rel,
  sourceFiles,
  expectNone,
} from "../helpers/project";

// Most of N3 is checked by the tool accessibility_audit. These tests cover
// what the tool does not check.

describe("N3: Accessibility", () => {
  it("sets German as the language of every page", () => {
    const htmlTags = sourceFiles().flatMap((file) =>
      jsxTags(file, ["html"]).map((tag) => ({ file, tag })),
    );
    expect(
      htmlTags.length,
      "N3: No <html> element found (root layout app/layout.tsx).",
    ).toBeGreaterThan(0);

    const violations = htmlTags
      .filter(({ tag }) => {
        const lang = attribute(tag, "lang");
        if (!lang?.initializer) return true;
        if (ts.isStringLiteral(lang.initializer)) return !/^de\b/i.test(lang.initializer.text);
        return false; // dynamic value counts as present
      })
      .map(({ file, tag }) => `${rel(file)}:${lineOf(tag)}`);
    expectNone(violations, 'N3: Set lang="de" on <html>.');
  });

  it("plays nothing automatically", () => {
    const violations: string[] = [];
    for (const file of sourceFiles()) {
      for (const tag of jsxTags(file, ["video", "audio", "iframe"])) {
        const autoPlay = attribute(tag, "autoPlay") ?? attribute(tag, "autoplay");
        const disabled =
          autoPlay?.initializer &&
          ts.isJsxExpression(autoPlay.initializer) &&
          autoPlay.initializer.expression?.kind === ts.SyntaxKind.FalseKeyword;
        if (autoPlay && !disabled) violations.push(`${rel(file)}:${lineOf(tag)} has autoPlay`);
      }
      if (/[?&]autoplay=(1|true)\b/i.test(readText(file))) {
        violations.push(`${rel(file)} uses autoplay=1 in a URL`);
      }
    }
    expectNone(violations, "N3: Videos and audio start only when the visitor clicks play.");
  });
});
