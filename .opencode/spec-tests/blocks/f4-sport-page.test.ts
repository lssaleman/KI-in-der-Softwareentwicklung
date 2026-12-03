import { describe, expect, it } from "vitest";
import {
  filesWithTag,
  internalLinks,
  linkMatchesRoute,
  pageClosure,
  pages,
  rel,
  sportPages,
  texts,
  type Route,
  expectNone,
} from "../helpers/project";

// Building block F4. Only relevant if the task builds or changes sport pages.

const TRIAL_URL = /probe|trial|anmeld|mitglied/i;

/** Files that offer the trial training request for a sport page: a form on the page itself or on a linked trial page. */
function trialFormFiles(page: Route): string[] {
  const own = pageClosure(page);
  const linkedTrialPages = pages().filter(
    (target) =>
      TRIAL_URL.test(target.url) &&
      own.flatMap(internalLinks).some((link) => linkMatchesRoute(link, target)),
  );
  const candidates = [...own, ...linkedTrialPages.flatMap(pageClosure)];
  return filesWithTag(candidates, "form");
}

describe("F4: Sport page", () => {
  it("exists for the sports of the club", () => {
    expect(
      sportPages().length,
      "F4: No sport pages found. Put them below a folder such as app/(routes)/sport/.",
    ).toBeGreaterThan(0);
  });

  it("offers a trial training request on every sport page", () => {
    const violations = sportPages()
      .filter((page) => trialFormFiles(page).length === 0)
      .map((page) => rel(page.file));
    expectNone(
      violations,
      "F4: These sport pages have no <form> for a trial training request, neither on the page nor on a linked trial page.",
    );
  });

  it("shows a message when a department has no teams or training times yet", () => {
    const violations = sportPages()
      .filter(
        (page) =>
          !/(keine|noch keine) .{0,60}(mannschaft|team|training)/i.test(texts(pageClosure(page))),
      )
      .map((page) => rel(page.file));
    expectNone(
      violations,
      'F4: Show a message such as "Für diese Abteilung gibt es noch keine Trainingszeiten." instead of an empty area.',
    );
  });

  it("confirms a sent trial training request", () => {
    const violations = sportPages()
      .filter(
        (page) =>
          !/danke|erfolgreich|gesendet|eingegangen|übermittelt|erhalten/i.test(
            texts(trialFormFiles(page)),
          ),
      )
      .map((page) => rel(page.file));
    expectNone(
      violations,
      'F4: After sending the request, show a confirmation such as "Vielen Dank, deine Anfrage ist eingegangen."',
    );
  });
});
