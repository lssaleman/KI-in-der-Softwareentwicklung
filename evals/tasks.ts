export type EvalTask = {
  id: string;
  size: "S" | "M" | "L";
  start: string;
  minutes: number;
  check: { hidden: true } | { hidden: false; files: string[] };
};

export const TASKS: EvalTask[] = [
  {
    id: "startseitenevents",
    size: "S",
    start: "tests-startzustand",
    minutes: 25,
    check: {
      hidden: true,
    },
  },
  {
    id: "mitgliedsschaft",
    size: "L",
    start: "tests-startzustand",
    minutes: 25,
    check: {
      hidden: false,
      files: ["evals/tests/acceptance/mitgliedsschaft.test.ts"],
    },
  },
  {
    id: "eventseite",
    size: "L",
    start: "tests-startzustand",
    minutes: 25,
    check: {
      hidden: false,
      files: ["evals/tests/acceptance/eventseite.test.ts"],
    },
  },
  {
    id: "vorstandsseite",
    size: "M",
    start: "tests-startzustand",
    minutes: 25,
    check: {
      hidden: true,
    },
  },
  {
    id: "rotation",
    size: "S",
    start: "tests-startzustand",
    minutes: 15,
    check: {
      hidden: true,
    },
  },
  {
    id: "spartenwebseite",
    size: "M",
    start: "tests-startzustand",
    minutes: 20,
    check: {
      hidden: true,
    },
  },
  {
    id: "spartensortierung",
    size: "M",
    start: "tests-startzustand",
    minutes: 20,
    check: {
      hidden: true,
    },
  },
  {
    id: "suchfunktion",
    size: "S",
    start: "tests-startzustand",
    minutes: 10,
    check: {
      hidden: true,
    },
  },
];
