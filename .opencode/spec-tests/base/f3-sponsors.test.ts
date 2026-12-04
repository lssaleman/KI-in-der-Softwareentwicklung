import path from "node:path";
import { describe, it } from "vitest";
import {
  attribute,
  elementText,
  hasJsx,
  jsxTags,
  lineOf,
  literalAttribute,
  pageClosure,
  pages,
  rel,
  sourceFiles,
  expectNone,
} from "../helpers/project";

// Sponsor components are the components whose file name contains "sponsor".
// If there are none, the club has no sponsors and F3 has nothing to check.
const sponsorComponents = sourceFiles().filter(
  (file) => /sponsor/i.test(path.basename(file)) && hasJsx(file),
);
const noSponsors = sponsorComponents.length === 0;

describe("F3: Sponsors", () => {
  it.skipIf(noSponsors)("shows the sponsors on every page", () => {
    const violations = pages()
      .filter((page) => !pageClosure(page).some((file) => sponsorComponents.includes(file)))
      .map((page) => rel(page.file));
    expectNone(
      violations,
      "F3: These pages show no sponsors. Put the sponsor component in the root layout, below the main content.",
    );
  });

  it.skipIf(noSponsors)("names the sponsor in the text alternative of every logo", () => {
    const violations = sponsorComponents.flatMap((file) =>
      jsxTags(file, ["img", "Image"])
        .filter((tag) => {
          const alt = attribute(tag, "alt");
          if (!alt?.initializer) return true;
          const literal = literalAttribute(tag, "alt");
          if (literal !== undefined) return literal.trim() === "";
          return !/name/i.test(alt.initializer.getText()); // dynamic: must use the sponsor's name
        })
        .map((tag) => `${rel(file)}:${lineOf(tag)}`),
    );
    expectNone(violations, "F3: Every sponsor logo needs an alt text with the sponsor's name.");
  });

  it.skipIf(noSponsors)("marks links to sponsor websites as external", () => {
    const violations = sponsorComponents.flatMap((file) =>
      jsxTags(file, ["a", "Link"])
        .filter((tag) => !(literalAttribute(tag, "href") ?? "").startsWith("/"))
        .filter(
          (tag) => !/extern|neue[mnrs]? (tab|fenster)|new (tab|window)/i.test(elementText(tag)),
        )
        .map((tag) => `${rel(file)}:${lineOf(tag)}`),
    );
    expectNone(
      violations,
      'F3: Mark sponsor links as external, e.g. with visible or screen-reader text such as "(externe Website)".',
    );
  });
});
