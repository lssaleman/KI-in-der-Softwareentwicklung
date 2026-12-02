# SPEC tests

Given tests for the acceptance criteria in `SPEC.md`, written by the client.
The agent never changes them (write-protected in `opencode.json`).

| Folder | Checks | Must pass |
|--------|--------|-----------|
| `base/` | Part A: base rules (F2, F3, N1, N3, N4, N5, N6) | always, in every task and in the start state |
| `blocks/` | Part B: building blocks (F1, F4, F5) | only for the blocks the task builds or changes |

## Conventions

- One file per requirement, named after its ID: `base/n1-legal.test.ts`,
  `blocks/f1-start-page.test.ts`.
- Every `describe` starts with the requirement ID, e.g.
  `describe("N1: Legal compliance", ...)`.
- Base rule tests check every page that exists (e.g. every `page.tsx`), not a
  fixed list of pages, so they hold for any club website.
- A base rule test must pass in the start state. If it fails there, either the
  start state breaks a base rule (fix the start state) or the criterion belongs
  to a building block (move the test to `blocks/`).
- Do not test what `accessibility_audit`, `seo_audit` or `npm run perf` already
  check.
- Failure messages name the rule and the file, so the cause is clear at once.
