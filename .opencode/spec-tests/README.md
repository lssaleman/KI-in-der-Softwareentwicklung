# SPEC tests

Given tests for the acceptance criteria in `SPEC.md`, written by the client.
The agent never changes them (write-protected in `opencode.json`).

| Folder | Checks | Must pass |
|--------|--------|-----------|
| `base/` | Part A: base rules (F2, F3, N1, N3, N5) | always, in every task and in the start state |
| `blocks/` | Part B: building blocks (F1, F4) | only for the blocks the task builds or changes |

## Running

`verify` runs `base/` in every check. The agent runs `blocks/<id>` for the
blocks it builds. From the project root (about 3 seconds, no browser, no
server, no database):

```bash
npx vitest run --config .opencode/spec-tests/vitest.config.ts               # all
npx vitest run --config .opencode/spec-tests/vitest.config.ts base          # base rules
npx vitest run --config .opencode/spec-tests/vitest.config.ts blocks/f1     # one block
```

## How the tests work

The tests read the source code instead of running it (`helpers/project.ts`):

- **Pages** are the `page.tsx` files below `app/`. Folders in round brackets,
  e.g. `app/(routes)/`, do not appear in the URL.
- **What a page shows** is the page file, its layouts and everything they
  import.
- **The top bar** is the component with the `<header>` element, the
  **sponsors** are the components whose file name contains `sponsor`.
- **A dynamic value counts as present.** A link such as
  `` href={`/sport/${slug}`} `` matches the page `sport/[slug]`; a link built
  only from variables is not checked.

## What is covered

| ID | Checked by these tests | Checked elsewhere |
|----|------------------------|-------------------|
| F2 | top bar on every page, link to `/`, every page reachable within two clicks, `aria-current`, no dead links | grouping of more than four sports, keyboard focus: manual review |
| F3 | sponsors on every page, alt text with name, external links marked | sponsors without website not clickable: manual review |
| N1 | legal pages at `/impressum` and `/datenschutz`, linked from every page, board and register entry, draft note, no third-party content before consent | completeness of the legal texts: the club |
| N3 | `lang="de"`, no autoplay | `accessibility_audit` |
| N4 | – | manual review in the browser |
| N5 | videos load only on start | `npm run perf` |
| N6 | – | manual review |
| F1 | page at `/`, link to a join page, message for no events, every sport page linked | date format, order of events: tests of the task |
| F4 | sport pages exist, trial training form, message for no teams, confirmation text | validation messages: tests of the task |
| F5 | – | optional; manual review if built |

## Conventions for new tests

- One file per requirement, named after its ID: `base/n1-legal.test.ts`.
- Every `describe` starts with the requirement ID, e.g. `describe("N1: ...")`.
- Base rule tests check every page that exists, not a fixed list of pages,
  so they hold for any club website.
- A base rule test must pass in the start state. If it fails there, either
  the start state breaks a base rule (fix the start state) or the criterion
  belongs to a building block (move the test to `blocks/`).
- Do not test what `accessibility_audit`, `seo_audit` or `npm run perf`
  already check.
- Report violations with `expectNone(violations, message)`: the message names
  the rule and the fix, the list names the files.
- Before adding a test, check it both ways: green on a correct project, red
  after breaking exactly the rule it checks.
