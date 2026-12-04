// Eval-Check: Vorstandsseite (Prompt 4).
// Prüft das Ergebnis von getBoardMembers, nicht die Aufrufkette: sortiert
// nach sort_order aufsteigend, in der Abfrage oder im Code.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getBoardMembers } from "@/app/services/boardService";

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

interface BoardMemberRow {
  id: string;
  first_name: string;
  last_name: string;
  position: string;
  description: string | null;
  image_url: string | null;
  email: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

function member(id: string, sortOrder: number, extra: Partial<BoardMemberRow> = {}): BoardMemberRow {
  return {
    id,
    first_name: "Vorname",
    last_name: `Nachname ${id}`,
    position: "Beisitz",
    description: null,
    image_url: null,
    email: null,
    sort_order: sortOrder,
    created_at: "2026-11-29T10:00:00+00:00",
    updated_at: "2026-11-29T10:00:00+00:00",
    ...extra,
  };
}

const CHAIR = member("chair", 1, {
  first_name: "Max",
  last_name: "Mustermann",
  position: "Vorsitzender",
  description: "Vorsitz des Vereins",
  image_url: "/bilder/vorstand/max.jpg",
  email: "vorsitz@example.org",
});
const TREASURER = member("treasurer", 2, { first_name: "Anna", position: "Schatzmeisterin" });
const SECRETARY = member("secretary", 3, { position: "Schriftführung" });
const YOUTH = member("youth", 10, { position: "Jugendwart" });

beforeEach(() => {
  db.reset();
});

describe("getBoardMembers", () => {
  it("lädt alle Vorstandsmitglieder aus der Tabelle board_members", async () => {
    db.state.tables.board_members = [TREASURER, CHAIR, SECRETARY];
    const result = await getBoardMembers();
    expect(db.state.queried).toContain("board_members");
    expect(sortedIds(result)).toEqual(["chair", "secretary", "treasurer"]);
  });

  it("sortiert nach sort_order aufsteigend", async () => {
    db.state.tables.board_members = [YOUTH, SECRETARY, CHAIR, TREASURER];
    const result = await getBoardMembers();
    expect(idsOf(result)).toEqual(["chair", "treasurer", "secretary", "youth"]);
  });

  it("gibt alle Felder zurück und lässt optionale Felder als null", async () => {
    db.state.tables.board_members = [TREASURER, CHAIR];
    expect(await getBoardMembers()).toEqual([CHAIR, TREASURER]);
  });

  it("gibt ein leeres Array zurück, wenn es keine Vorstandsmitglieder gibt", async () => {
    db.state.tables.board_members = [];
    expect(await getBoardMembers()).toEqual([]);
  });

  it("wirft einen Fehler bei einem Datenbankfehler", async () => {
    db.state.tables.board_members = [CHAIR];
    db.fail();
    await expectDatabaseError(getBoardMembers());
  });
});

describeMigrationAndSeed("board_members");
