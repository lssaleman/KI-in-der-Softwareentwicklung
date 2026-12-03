// Eval-Check: Spartensortierung und Filter (Prompt 8).
// Prüft die Ergebnisse, nicht die Aufrufkette. getAllDivisions hat keine
// vorgegebene Reihenfolge; getDivisionsSorted darf in der Abfrage oder im
// Code sortieren.

import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  filterDivisions,
  getAllDivisions,
  getDivisionsSorted,
} from "@/app/services/divisionService";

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
// Testdaten
// ---------------------------------------------------------------------------

interface DivisionRow {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  member_count: number;
  created_at: string;
  updated_at: string;
}

function division(id: string, name: string, extra: Partial<DivisionRow> = {}): DivisionRow {
  return {
    id,
    name,
    description: null,
    image_url: null,
    member_count: 0,
    created_at: "2026-11-29T10:00:00+00:00",
    updated_at: "2026-11-29T10:00:00+00:00",
    ...extra,
  };
}

// Namen, bei denen Postgres-Sortierung, localeCompare und Array.sort übereinstimmen.
const TENNIS = division("tennis", "Tennis", { description: "Tennisabteilung", member_count: 80 });
const FOOTBALL = division("football", "Fußball", {
  description: "Fußballabteilung",
  image_url: "/bilder/fussball.jpg",
  member_count: 150,
});
const BASKETBALL = division("basketball", "Basketball", { member_count: 60 });
const HANDBALL = division("handball", "Handball", { member_count: 45 });
const ATHLETICS = division("athletics", "Leichtathletik", { member_count: 70 });

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

const ALL = [TENNIS, FOOTBALL, BASKETBALL];

beforeEach(() => {
  db.reset();
});

describe("getAllDivisions", () => {
  it("lädt alle Sparten aus der Tabelle divisions", async () => {
    db.state.tables.divisions = [TENNIS, FOOTBALL, BASKETBALL];
    const result = await getAllDivisions();
    expect(db.state.queried).toContain("divisions");
    expect(sortedIds(result)).toEqual(["basketball", "football", "tennis"]);
  });

  it("gibt die Sparten mit allen Feldern des Interface zurück", async () => {
    db.state.tables.divisions = [FOOTBALL];
    expect(await getAllDivisions()).toEqual([FOOTBALL]);
  });

  it("gibt ein leeres Array zurück, wenn es keine Sparten gibt", async () => {
    db.state.tables.divisions = [];
    expect(await getAllDivisions()).toEqual([]);
  });

  it("wirft einen Fehler bei einem Datenbankfehler", async () => {
    db.state.tables.divisions = [TENNIS];
    db.fail();
    await expectDatabaseError(getAllDivisions());
  });
});

describe("getDivisionsSorted", () => {
  it("gibt die Sparten alphabetisch nach Name sortiert zurück", async () => {
    db.state.tables.divisions = [TENNIS, FOOTBALL, BASKETBALL];
    const result = await getDivisionsSorted();
    expect(result.map((row) => row.name)).toEqual(["Basketball", "Fußball", "Tennis"]);
  });

  it("sortiert unabhängig von der Reihenfolge in der Datenbank", async () => {
    db.state.tables.divisions = [ATHLETICS, BASKETBALL, TENNIS, HANDBALL, FOOTBALL];
    const result = await getDivisionsSorted();
    expect(result.map((row) => row.name)).toEqual([
      "Basketball",
      "Fußball",
      "Handball",
      "Leichtathletik",
      "Tennis",
    ]);
  });

  it("gibt ein leeres Array zurück, wenn es keine Sparten gibt", async () => {
    db.state.tables.divisions = [];
    expect(await getDivisionsSorted()).toEqual([]);
  });

  it("wirft einen Fehler bei einem Datenbankfehler", async () => {
    db.fail();
    await expectDatabaseError(getDivisionsSorted());
  });
});

describe("filterDivisions", () => {
  it("filtert nach Name, ohne Groß- und Kleinschreibung zu beachten", () => {
    const result = filterDivisions(ALL, "fußball");
    expect(result.map((row) => row.name)).toEqual(["Fußball"]);
  });

  it("findet Teiltreffer im Namen", () => {
    const result = filterDivisions(ALL, "ball");
    expect(result.map((row) => row.name).sort()).toEqual(["Basketball", "Fußball"]);
  });

  it("gibt bei leerem Suchbegriff alle Sparten zurück", () => {
    expect(filterDivisions(ALL, "")).toHaveLength(3);
  });

  it("gibt ein leeres Array zurück, wenn nichts passt", () => {
    expect(filterDivisions(ALL, "Schwimmen")).toEqual([]);
  });

  it("filtert auch bei Großbuchstaben im Suchbegriff", () => {
    const result = filterDivisions(ALL, "TENNIS");
    expect(result.map((row) => row.name)).toEqual(["Tennis"]);
  });

  it("funktioniert mit einer leeren Liste", () => {
    expect(filterDivisions([], "test")).toEqual([]);
  });
});
