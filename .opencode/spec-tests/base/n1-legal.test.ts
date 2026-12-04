import { describe, expect, it } from "vitest";
import {
  cssFiles,
  internalLinks,
  jsxTags,
  literalAttribute,
  lineOf,
  pageAt,
  pageClosure,
  pageContentFiles,
  pages,
  readText,
  rel,
  sourceFiles,
  texts,
  expectNone,
} from "../helpers/project";

const LEGAL_PAGES = ["/impressum", "/datenschutz"];

// Third-party hosts whose content must not load before consent.
const THIRD_PARTY_HOSTS =
  /(googletagmanager\.com|google-analytics\.com|connect\.facebook\.net|youtube(-nocookie)?\.com\/embed|player\.vimeo\.com|maps\.google\.|google\.[a-z.]+\/maps|fonts\.googleapis\.com|fonts\.gstatic\.com|use\.typekit\.net)/i;
const CONSENT = /consent|einwilligung|zustimm/i;
const LOADING_TAGS = ["iframe", "script", "link", "video", "audio", "source", "embed", "object"];

function isExternal(url: string | undefined): boolean {
  return url !== undefined && /^(https?:)?\/\//i.test(url);
}

describe("N1: Legal compliance", () => {
  it("has a legal notice at /impressum and a privacy policy at /datenschutz", () => {
    const missing = LEGAL_PAGES.filter((url) => !pageAt(url));
    expectNone(
      missing,
      "N1: No page at these URLs. Note: folders in round brackets, e.g. app/(routes)/, do not appear in the URL; other folders do.",
    );
  });

  it("links the legal notice and the privacy policy from every page", () => {
    const violations = pages().flatMap((page) => {
      const linked = pageClosure(page)
        .flatMap(internalLinks)
        .map((link) => `/${link.pattern.join("/")}`);
      return LEGAL_PAGES.filter((url) => !linked.includes(url)).map(
        (url) => `${rel(page.file)}: no link to ${url}`,
      );
    });
    expectNone(
      violations,
      "N1: Link both pages on every page, e.g. in the footer of the root layout.",
    );
  });

  it("shows the board and the register entry in the legal notice", () => {
    const page = pageAt("/impressum");
    expect(page, "N1: No page at /impressum.").toBeDefined();
    if (!page) return;
    const text = texts(pageContentFiles(page));
    const missing = [
      { name: "authorised representatives (board)", pattern: /vorstand|vertret/i },
      { name: "register entry", pattern: /register/i },
    ]
      .filter((item) => !item.pattern.test(text))
      .map((item) => item.name);
    expectNone(missing, "N1: The legal notice does not mention these items.");
  });

  it("marks the privacy policy as a draft that the club must review", () => {
    const page = pageAt("/datenschutz");
    expect(page, "N1: No page at /datenschutz.").toBeDefined();
    if (!page) return;
    expect(
      /entwurf/i.test(texts(pageContentFiles(page))),
      "N1: The privacy policy must say that it is a draft (Entwurf) to be reviewed by the club.",
    ).toBe(true);
  });

  it("loads no third-party content before the visitor has given consent", () => {
    const violations: string[] = [];
    for (const file of sourceFiles()) {
      if (CONSENT.test(readText(file))) continue; // content behind a consent check
      for (const tag of jsxTags(file, LOADING_TAGS)) {
        const url = literalAttribute(tag, "src") ?? literalAttribute(tag, "href");
        if (isExternal(url)) violations.push(`${rel(file)}:${lineOf(tag)} loads ${url}`);
      }
      const match = THIRD_PARTY_HOSTS.exec(readText(file));
      if (match) violations.push(`${rel(file)} uses ${match[0]}`);
    }
    for (const file of cssFiles()) {
      const match =
        /@import\s+url\(\s*["']?(https?:)?\/\/[^)]*\)|url\(\s*["']?https?:\/\/[^)]*\)/i.exec(
          readText(file),
        );
      if (match) violations.push(`${rel(file)} loads ${match[0]}`);
    }
    expectNone(
      [...new Set(violations)],
      "N1: Load third-party content (videos, maps, fonts, trackers) only after consent. Use next/font for fonts.",
    );
  });
});
