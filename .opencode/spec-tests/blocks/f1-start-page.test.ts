import { describe, expect, it } from "vitest";
import {
  internalLinks,
  linkMatchesRoute,
  linkTargetExists,
  pageAt,
  pageClosure,
  sportPages,
  texts,
  expectNone,
} from "../helpers/project";

// Building block F1. Only relevant if the task builds or changes the start page.

const JOIN_URL = /mitglied|beitr|join|anmeld|probetrain/i;

function startPageFiles(): string[] {
  const page = pageAt("/");
  return page ? pageClosure(page) : [];
}

describe("F1: Start page", () => {
  it("exists at /", () => {
    expect(pageAt("/"), "F1: No page at /.").toBeDefined();
  });

  it("reaches a way to join the club with one click", () => {
    const joinLinks = startPageFiles()
      .flatMap(internalLinks)
      .filter((link) => link.pattern.some((segment) => JOIN_URL.test(segment)))
      .filter((link) => linkTargetExists(link));
    expect(
      joinLinks.length,
      'F1: The start page needs a link to an existing page for joining the club, e.g. "/mitglied-werden".',
    ).toBeGreaterThan(0);
  });

  it("shows a message instead of an empty event list", () => {
    expect(
      /keine .{0,60}(veranstaltung|termin|event)/i.test(texts(startPageFiles())),
      'F1: Show a message such as "Derzeit sind keine Veranstaltungen geplant." when there are no upcoming events.',
    ).toBe(true);
  });

  it.skipIf(sportPages().length === 0)("reaches every sport page from the start page", () => {
    const links = startPageFiles().flatMap(internalLinks);
    const violations = sportPages()
      .filter((page) => !links.some((link) => linkMatchesRoute(link, page)))
      .map((page) => page.url);
    expectNone(violations, "F1: These sport pages are not linked from the start page.");
  });
});
