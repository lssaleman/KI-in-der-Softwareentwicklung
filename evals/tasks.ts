export type EvalTask = {
  id: string
  size: 'S' | 'M' | 'L'
  start: string
  minutes: number
  check: { hidden: true } | { hidden: false; files: string[] }
}

export const TASKS: EvalTask[] = [
  {
    id: "rotation",
    size: "M",
    start: "tests-startzustand",
    minutes: 15,
    check: {
      hidden: true
    }
  }
];