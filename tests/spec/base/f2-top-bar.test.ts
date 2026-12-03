import { describe, it } from "vitest";
import {
  closure,
  filesWithTag,
  internalLinks,
  linkMatchesRoute,
  linkTargetExists,
  pageClosure,
  pages,
  readText,
  rel,
  routes,
  sourceFiles,
  type Link,
  type Route,
  expectNone,
} from "../helpers/project";

// The top bar is the <header> element that every page shows.
function topBarFiles(page: Route): string[] {
  return filesWithTag(pageClosure(page), "header");
}

function linksOf(files: string[]): Link[] {
  return closure(files).flatMap(internalLinks);
}

describe("F2: Top bar", () => {
  it("shows a top bar on every page", () => {
    const violations = pages()
      .filter((page) => topBarFiles(page).length === 0)
      .map((page) => rel(page.file));
    expectNone(violations, "F2: These pages show no <header>. Put the top bar in the root layout.");
  });

  it("leads back to the start page from the logo or club name", () => {
    const violations = pages()
      .filter((page) => topBarFiles(page).length > 0)
      .filter((page) => !linksOf(topBarFiles(page)).some((link) => link.pattern.length === 0))
      .map((page) => rel(page.file));
    expectNone(violations, 'F2: The top bar of these pages has no link to "/".');
  });

  it("reaches every subpage from the top bar with at most two clicks", () => {
    const allPages = pages();
    const firstClick = linksOf(allPages.flatMap(topBarFiles));
    const secondClick = allPages
      .filter((page) => firstClick.some((link) => linkMatchesRoute(link, page)))
      .flatMap((page) => linksOf(pageClosure(page)));
    const reachable = [...firstClick, ...secondClick];

    const violations = allPages
      .filter((page) => !["/", "/impressum", "/datenschutz"].includes(page.url))
      .filter((page) => !reachable.some((link) => linkMatchesRoute(link, page)))
      .map((page) => page.url);
    expectNone(violations, "F2: These pages cannot be reached from the top bar.");
  });

  it("highlights the page the visitor is on", () => {
    const violations = pages()
      .filter((page) => topBarFiles(page).length > 0)
      .filter(
        (page) =>
          !closure(topBarFiles(page)).some((file) => readText(file).includes("aria-current")),
      )
      .map((page) => rel(page.file));
    expectNone(
      violations,
      'F2: Mark the current page in the top bar with aria-current="page" (e.g. with usePathname).',
    );
  });

  it("contains no links to pages that do not exist", () => {
    const allRoutes = routes();
    const violations = sourceFiles()
      .flatMap(internalLinks)
      .filter((link) => !linkTargetExists(link, allRoutes))
      .map((link) => `${rel(link.file)}:${link.line} -> ${link.raw}`);
    expectNone(
      violations,
      "F2: No page, route handler or file in public/ answers these links. Folders in round brackets do not appear in the URL.",
    );
  });
});
