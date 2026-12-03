import { describe, it } from "vitest";
import {
  attribute,
  elementText,
  jsxTags,
  lineOf,
  literalAttribute,
  rel,
  sourceFiles,
  expectNone,
} from "../helpers/project";

// Load times and the Lighthouse score are measured by `npm run perf`.
// This test covers what can be decided from the source code.

describe("N5: Performance", () => {
  it("loads videos only when the visitor starts them", () => {
    const violations: string[] = [];
    for (const file of sourceFiles()) {
      for (const tag of jsxTags(file, ["video"])) {
        const preload = attribute(tag, "preload");
        const preloadNone = literalAttribute(tag, "preload") === "none";
        const dynamicPreload =
          preload !== undefined && literalAttribute(tag, "preload") === undefined;
        const hasSource = attribute(tag, "src") !== undefined || /<source\b/.test(elementText(tag));
        if (hasSource && !preloadNone && !dynamicPreload) {
          violations.push(`${rel(file)}:${lineOf(tag)}`);
        }
      }
    }
    expectNone(
      violations,
      'N5: Give every <video> preload="none" or set its source only on click.',
    );
  });
});
