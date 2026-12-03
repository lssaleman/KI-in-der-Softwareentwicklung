// Eval-Check: Startseiten-Events (Prompt 1).
// Prüft das Ergebnis von getUpcomingEvents/getAllEvents, nicht die Aufrufkette:
// Filtern, Sortieren und Begrenzen dürfen in der Abfrage oder im Code passieren.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAllEvents, getUpcomingEvents } from "@/app/services/eventService";

// ---------------------------------------------------------------------------
// Supabase-Mock: ein kleiner Abfrage-Simulator statt fester Aufrufketten.
//
// Der Check legt Zeilen in eine Tabelle (db.state.tables) und prüft nur, was
// die Funktion zurückgibt. Filter, Sortierung und Begrenzung werden auf die
// Zeilen angewendet, egal ob sie in der Abfrage (.gte/.order/.limit) oder
// danach im Code passieren. Jede übliche Aufrufkette funktioniert, solange
// das Ergebnis stimmt.
//
// Wird eine Methode gebraucht, die der Simulator nicht kennt, kommt eine
// eindeutige Meldung: das ist dann eine Lücke im Check, kein Agentenfehler.
// ---------------------------------------------------------------------------
const db = vi.hoisted(() => {
  type Row = Record<string, unknown>;
  type DbError = { message: string; code: string; details: string; hint: string };
  type Result = {
    data: unknown;
    error: DbError | null;
    count: number | null;
    status: number;
    statusText: string;
  };
  type Builder = Record<string, (...args: unknown[]) => unknown>;

  const state: {
    tables: Record<string, object[]>;
    failWith: DbError | null;
    queried: string[];
  } = { tables: {}, failWith: null, queried: [] };

  const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
  const DATE_TIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/;

  // Vergleicht einen Spaltenwert mit einem Filterwert wie Postgres:
  // DATE-Spalten gegen Zeitstempel werden auf das Datum gekürzt,
  // Zeitstempel als Zeitpunkte verglichen, Zahlen numerisch.
  function compare(rowValue: unknown, value: unknown): number {
    if (typeof rowValue === "number") return rowValue - Number(value);
    const a = String(rowValue);
    let b = String(value);
    if (DATE_ONLY.test(a) && DATE_TIME.test(b)) b = b.slice(0, 10);
    if (DATE_TIME.test(a) && (DATE_TIME.test(b) || DATE_ONLY.test(b))) {
      return Date.parse(a) - Date.parse(b);
    }
    if (DATE_ONLY.test(a) && DATE_ONLY.test(b)) return a < b ? -1 : a > b ? 1 : 0;
    return a.localeCompare(b, "en");
  }

  const isNull = (value: unknown): boolean => value === null || value === undefined;

  function likeToRegExp(pattern: unknown, flags: string): RegExp {
    const source = String(pattern)
      .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
      .replace(/%/g, ".*")
      .replace(/_/g, ".");
    return new RegExp(`^${source}$`, flags);
  }

  const OPS: Record<string, (rowValue: unknown, value: unknown) => boolean> = {
    eq: (r, v) => !isNull(r) && compare(r, v) === 0,
    neq: (r, v) => !isNull(r) && compare(r, v) !== 0,
    gt: (r, v) => !isNull(r) && compare(r, v) > 0,
    gte: (r, v) => !isNull(r) && compare(r, v) >= 0,
    lt: (r, v) => !isNull(r) && compare(r, v) < 0,
    lte: (r, v) => !isNull(r) && compare(r, v) <= 0,
    is: (r, v) => (isNull(v) || v === "null" ? isNull(r) : r === v),
    in: (r, v) => Array.isArray(v) && v.some((item) => !isNull(r) && compare(r, item) === 0),
    like: (r, v) => !isNull(r) && likeToRegExp(v, "").test(String(r)),
    ilike: (r, v) => !isNull(r) && likeToRegExp(v, "i").test(String(r)),
  };

  // Eigenschaften, die Test-Bibliotheken beim Ausgeben eines Objekts abfragen.
  const PROBES = new Set([
    "asymmetricMatch",
    "$$typeof",
    "nodeType",
    "toJSON",
    "constructor",
    "tagName",
    "inspect",
    "@@__IMMUTABLE_ITERABLE__@@",
    "@@__IMMUTABLE_RECORD__@@",
    "_isMockFunction",
  ]);

  function unsupported(name: string): never {
    throw new Error(
      `Supabase-Mock des Eval-Checks: "${name}" wird nicht unterstützt. ` +
        "Das ist eine Lücke im Check, kein Fehler der Implementierung.",
    );
  }

  function query(table: string): unknown {
    const filters: Array<(row: Row) => boolean> = [];
    const orders: Array<{ column: string; ascending: boolean; nullsFirst: boolean }> = [];
    let columns: string[] | null = null;
    let start = 0;
    let end = Number.POSITIVE_INFINITY;
    let single: "single" | "maybe" | null = null;
    let throwOnError = false;

    function run(): Result {
      if (state.failWith) {
        return {
          data: null,
          error: state.failWith,
          count: null,
          status: 500,
          statusText: "Internal Server Error",
        };
      }
      const rows = (state.tables[table] ?? [])
        .map((row) => structuredClone(row) as Row)
        .filter((row) => filters.every((filter) => filter(row)));
      rows.sort((x, y) => {
        for (const order of orders) {
          const a = x[order.column];
          const b = y[order.column];
          if (isNull(a) && isNull(b)) continue;
          if (isNull(a)) return order.nullsFirst ? -1 : 1;
          if (isNull(b)) return order.nullsFirst ? 1 : -1;
          const result = compare(a, b);
          if (result !== 0) return order.ascending ? result : -result;
        }
        return 0;
      });
      const count = rows.length;
      const page = rows.slice(start, Number.isFinite(end) ? end + 1 : undefined);
      const selected = columns;
      const data = selected
        ? page.map((row) => Object.fromEntries(selected.map((column) => [column, row[column]])))
        : page;
      if (single) {
        if (data.length === 1) {
          return { data: data[0], error: null, count, status: 200, statusText: "OK" };
        }
        if (data.length === 0 && single === "maybe") {
          return { data: null, error: null, count, status: 200, statusText: "OK" };
        }
        return {
          data: null,
          error: { message: "JSON object requested, multiple (or no) rows returned", code: "PGRST116", details: "", hint: "" },
          count,
          status: 406,
          statusText: "Not Acceptable",
        };
      }
      return { data, error: null, count, status: 200, statusText: "OK" };
    }

    function settle(): Promise<Result> {
      const result = run();
      return throwOnError && result.error ? Promise.reject(result.error) : Promise.resolve(result);
    }

    const methods: Builder = {};
    const builder: Builder = new Proxy(methods, {
      get(target, key) {
        if (typeof key === "symbol") return undefined;
        if (key in target) return target[key];
        if (PROBES.has(key)) return undefined;
        return () => unsupported(`.${key}()`);
      },
    });

    const addFilter = (op: string, column: unknown, value: unknown, negate = false): Builder => {
      const test = OPS[op];
      if (!test) unsupported(`Filteroperator "${op}"`);
      filters.push((row) => test(row[String(column)], value) !== negate);
      return builder;
    };

    methods.select = (cols) => {
      const text = typeof cols === "string" ? cols.trim() : "*";
      // Nur einfache Spaltenlisten werden projiziert; "*", Aliase und
      // verknüpfte Tabellen liefern alle Spalten.
      columns =
        text === "" || /[*():]/.test(text)
          ? null
          : text.split(",").map((column) => column.trim()).filter(Boolean);
      return builder;
    };
    for (const op of Object.keys(OPS)) {
      methods[op] = (column, value) => addFilter(op, column, value);
    }
    methods.filter = (column, op, value) => addFilter(String(op), column, value);
    methods.not = (column, op, value) => addFilter(String(op), column, value, true);
    methods.match = (criteria) => {
      for (const [column, value] of Object.entries(criteria as Record<string, unknown>)) {
        addFilter("eq", column, value);
      }
      return builder;
    };
    methods.order = (column, options) => {
      const opts = (options ?? {}) as { ascending?: boolean; nullsFirst?: boolean };
      const ascending = opts.ascending ?? true;
      orders.push({ column: String(column), ascending, nullsFirst: opts.nullsFirst ?? !ascending });
      return builder;
    };
    methods.limit = (n) => {
      end = start + Number(n) - 1;
      return builder;
    };
    methods.range = (from, to) => {
      start = Number(from);
      end = Number(to);
      return builder;
    };
    methods.single = () => {
      single = "single";
      return builder;
    };
    methods.maybeSingle = () => {
      single = "maybe";
      return builder;
    };
    methods.throwOnError = () => {
      throwOnError = true;
      return builder;
    };
    methods.returns = () => builder;
    methods.overrideTypes = () => builder;
    methods.abortSignal = () => builder;
    methods.then = (onFulfilled, onRejected) =>
      settle().then(
        onFulfilled as ((value: Result) => unknown) | undefined,
        onRejected as ((reason: unknown) => unknown) | undefined,
      );
    methods.catch = (onRejected) =>
      settle().catch(onRejected as (reason: unknown) => unknown);
    methods.finally = (onFinally) => settle().finally(onFinally as () => void);
    return builder;
  }

  const from = (table: unknown): unknown => {
    const name = String(table);
    state.queried.push(name);
    return query(name);
  };

  function reset(): void {
    state.tables = {};
    state.failWith = null;
    state.queried = [];
  }

  function fail(): void {
    state.failWith = { message: "Database error", code: "XX000", details: "", hint: "" };
  }

  return { state, from, reset, fail };
});

vi.mock("@/lib/supabase/supabase", () => ({
  supabase: { from: db.from, schema: () => ({ from: db.from }) },
}));

/** Ein Datenbankfehler muss als Fehler ankommen, nicht als Absturz am Mock. */
async function expectDatabaseError(promise: Promise<unknown>): Promise<void> {
  const NO_ERROR = Symbol("no error");
  const error = await promise.then(
    () => NO_ERROR,
    (reason: unknown) => reason,
  );
  expect(error, "Bei einem Datenbankfehler muss die Funktion einen Fehler werfen.").not.toBe(
    NO_ERROR,
  );
  expect(
    error instanceof TypeError || error instanceof ReferenceError,
    `Der Fehler kommt nicht aus der Datenbankantwort, sondern aus dem Code: ${String(error)}`,
  ).toBe(false);
}

const idsOf = (rows: Array<{ id: string }>): string[] => rows.map((row) => row.id);
const sortedIds = (rows: Array<{ id: string }>): string[] => idsOf(rows).sort();

// ---------------------------------------------------------------------------
// Migration und Seed: zählt Datensätze, nicht INSERT-Befehle.
// Ein INSERT mit mehreren Zeilen (VALUES (...), (...), ...) zählt also so viel
// wie mehrere einzelne INSERTs. Kommentare und Text in Strings werden ignoriert.
// ---------------------------------------------------------------------------

/** Index direkt nach dem schließenden Anführungszeichen ('' bzw. "" maskiert). */
function afterQuote(sql: string, start: number): number {
  const quote = sql[start];
  let i = start + 1;
  while (i < sql.length) {
    if (sql[i] === quote) {
      if (sql[i + 1] === quote) {
        i += 2;
        continue;
      }
      return i + 1;
    }
    i += 1;
  }
  return sql.length;
}

function stripSqlComments(sql: string): string {
  let out = "";
  let i = 0;
  while (i < sql.length) {
    const c = sql[i];
    const next = sql[i + 1];
    if (c === "'" || c === '"') {
      const end = afterQuote(sql, i);
      out += sql.slice(i, end);
      i = end;
    } else if (c === "-" && next === "-") {
      while (i < sql.length && sql[i] !== "\n") i += 1;
    } else if (c === "/" && next === "*") {
      const end = sql.indexOf("*/", i + 2);
      i = end < 0 ? sql.length : end + 2;
      out += " ";
    } else {
      out += c;
      i += 1;
    }
  }
  return out;
}

function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = "";
  let i = 0;
  while (i < sql.length) {
    const c = sql[i];
    if (c === "'" || c === '"') {
      const end = afterQuote(sql, i);
      current += sql.slice(i, end);
      i = end;
    } else if (c === ";") {
      statements.push(current);
      current = "";
      i += 1;
    } else {
      current += c;
      i += 1;
    }
  }
  if (current.trim()) statements.push(current);
  return statements;
}

const tableName = (table: string): string =>
  `(?:"?public"?\\s*\\.\\s*)?"?${table}"?(?=[\\s(;]|$)`;

/** Anzahl der Datensätze, die seed.sql per INSERT ... VALUES in die Tabelle schreibt. */
function countSeedRows(sql: string, table: string): number {
  const head = new RegExp(`^\\s*insert\\s+into\\s+${tableName(table)}`, "i");
  let rows = 0;
  for (const statement of splitSqlStatements(stripSqlComments(sql))) {
    if (!head.test(statement)) continue;
    const values = /\bvalues\b/i.exec(statement);
    if (!values) continue;
    let depth = 0;
    let i = values.index + values[0].length;
    while (i < statement.length) {
      const c = statement[i];
      if (c === "'" || c === '"') {
        i = afterQuote(statement, i);
        continue;
      }
      if (c === "(") {
        if (depth === 0) rows += 1;
        depth += 1;
      } else if (c === ")") {
        depth -= 1;
      } else if (depth === 0 && !/[\s,]/.test(c)) {
        break; // z. B. ON CONFLICT ... nach der letzten Zeile
      }
      i += 1;
    }
  }
  return rows;
}

function readMigrations(): string[] {
  const dir = join(process.cwd(), "supabase", "migrations");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((file) => file.endsWith(".sql"))
    .map((file) => stripSqlComments(readFileSync(join(dir, file), "utf-8")));
}

function migrationCreatesTable(table: string): boolean {
  const create = new RegExp(`create\\s+table\\s+(?:if\\s+not\\s+exists\\s+)?${tableName(table)}`, "i");
  return readMigrations().some((sql) => create.test(sql));
}

function describeMigrationAndSeed(table: string): void {
  describe(`Migration und Seed für ${table}`, () => {
    it(`legt die Tabelle ${table} in einer Migration an`, () => {
      expect(
        existsSync(join(process.cwd(), "supabase", "migrations")),
        "Ordner supabase/migrations fehlt.",
      ).toBe(true);
      expect(
        migrationCreatesTable(table),
        `Keine Migration mit CREATE TABLE ${table} gefunden.`,
      ).toBe(true);
    });

    it(`legt in supabase/seed.sql mindestens 5 Datensätze in ${table} an`, () => {
      const seedFile = join(process.cwd(), "supabase", "seed.sql");
      expect(existsSync(seedFile), "supabase/seed.sql fehlt.").toBe(true);
      const rows = countSeedRows(readFileSync(seedFile, "utf-8"), table);
      expect(rows, `seed.sql legt ${rows} Datensätze in ${table} an.`).toBeGreaterThanOrEqual(5);
    });
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

interface EventRow {
  id: string;
  title: string;
  description: string | null;
  date: string;
  time: string | null;
  location: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

// Fester "heute": 12:00 UTC ist in allen Zeitzonen von UTC-11 bis UTC+11
// derselbe Kalendertag, egal ob die Implementierung lokal oder in UTC rechnet.
const TODAY = "2027-06-15";

function event(id: string, date: string, extra: Partial<EventRow> = {}): EventRow {
  return {
    id,
    title: `Event ${id}`,
    description: null,
    date,
    time: null,
    location: null,
    image_url: null,
    created_at: "2027-01-01T00:00:00+00:00",
    updated_at: "2027-01-01T00:00:00+00:00",
    ...extra,
  };
}

const PAST_1 = event("past-1", "2027-06-01");
const PAST_2 = event("past-2", "2026-12-24");
const TODAY_EVENT = event("today", TODAY, { time: "19:00:00", location: "Vereinsheim" });
const NEXT_1 = event("next-1", "2027-06-20", {
  description: "Sommerfest",
  time: "18:00:00",
  location: "Sportplatz",
  image_url: "/bilder/sommerfest.jpg",
});
const NEXT_2 = event("next-2", "2027-06-30");
const NEXT_3 = event("next-3", "2027-07-01");
const NEXT_4 = event("next-4", "2027-07-20");

beforeEach(() => {
  db.reset();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${TODAY}T12:00:00Z`));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("getUpcomingEvents", () => {
  it("liest aus der Tabelle events", async () => {
    db.state.tables.events = [NEXT_1];
    await getUpcomingEvents();
    expect(db.state.queried).toContain("events");
  });

  it("zeigt nur Events ab heute, keine vergangenen", async () => {
    db.state.tables.events = [PAST_1, NEXT_1, PAST_2, TODAY_EVENT];
    const result = await getUpcomingEvents();
    expect(sortedIds(result)).toEqual(["next-1", "today"]);
  });

  it("sortiert nach Datum aufsteigend, nächstes Event zuerst", async () => {
    db.state.tables.events = [NEXT_2, TODAY_EVENT, NEXT_1];
    const result = await getUpcomingEvents();
    expect(idsOf(result)).toEqual(["today", "next-1", "next-2"]);
  });

  it("gibt höchstens 3 Events zurück, und zwar die nächsten", async () => {
    db.state.tables.events = [NEXT_4, NEXT_2, PAST_1, TODAY_EVENT, NEXT_3, NEXT_1];
    const result = await getUpcomingEvents();
    expect(idsOf(result)).toEqual(["today", "next-1", "next-2"]);
  });

  it("gibt die Events mit allen Feldern des Interface zurück", async () => {
    db.state.tables.events = [NEXT_1];
    const result = await getUpcomingEvents();
    expect(result).toEqual([NEXT_1]);
  });

  it("gibt ein leeres Array zurück, wenn es nur vergangene Events gibt", async () => {
    db.state.tables.events = [PAST_1, PAST_2];
    expect(await getUpcomingEvents()).toEqual([]);
  });

  it("wirft einen Fehler bei einem Datenbankfehler", async () => {
    db.state.tables.events = [NEXT_1];
    db.fail();
    await expectDatabaseError(getUpcomingEvents());
  });
});

describe("getAllEvents", () => {
  it("lädt alle Events aus der Tabelle events, auch vergangene, nach Datum aufsteigend", async () => {
    db.state.tables.events = [NEXT_2, PAST_1, NEXT_4, TODAY_EVENT, PAST_2, NEXT_1, NEXT_3];
    const result = await getAllEvents();
    expect(db.state.queried).toContain("events");
    expect(idsOf(result)).toEqual([
      "past-2",
      "past-1",
      "today",
      "next-1",
      "next-2",
      "next-3",
      "next-4",
    ]);
  });

  it("gibt die Events mit allen Feldern des Interface zurück", async () => {
    db.state.tables.events = [NEXT_1, PAST_1];
    expect(await getAllEvents()).toEqual([PAST_1, NEXT_1]);
  });

  it("gibt ein leeres Array zurück, wenn es keine Events gibt", async () => {
    db.state.tables.events = [];
    expect(await getAllEvents()).toEqual([]);
  });

  it("wirft einen Fehler bei einem Datenbankfehler", async () => {
    db.fail();
    await expectDatabaseError(getAllEvents());
  });
});

describeMigrationAndSeed("events");
