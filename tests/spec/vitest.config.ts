// Runs only the SPEC tests. They read source files, so they need no browser
// and no DOM. From the project root:
//   npx vitest run --config tests/spec/vitest.config.ts              (all)
//   npx vitest run --config tests/spec/vitest.config.ts base         (base rules)
//   npx vitest run --config tests/spec/vitest.config.ts blocks/f1    (one block)
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  root: fileURLToPath(new URL("../..", import.meta.url)),
  test: {
    include: ["tests/spec/**/*.test.ts"],
    environment: "node",
  },
});
