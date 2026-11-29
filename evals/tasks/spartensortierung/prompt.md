# Prompt 8: M – Spartensortierung und Filter

Implementiere Funktionen, die alle Sparten aus der Datenbank laden, alphabetisch nach Name sortiert und nach einem Suchbegriff filterbar macht.

## Funktionale Anforderungen

- Alle Sparten aus Supabase-Tabelle `divisions` laden.
- Ergebnis alphabetisch nach Name sortieren (ascending).
- Optionale Filterung nach Name (case-insensitive, partial match).
- Error-Handling bei Datenbankfehlern.

## Datenbankdefinition

Die Supabase-Tabelle `divisions` wurde bereits in Prompt 6 erstellt:

| Spalte | Datentyp | Eigenschaften |
|---|---|---|
| id | UUID | Primary Key, Default gen_random_uuid() |
| name | TEXT | NOT NULL |
| description | TEXT | NULL erlaubt |
| image_url | TEXT | NULL erlaubt |
| member_count | INTEGER | Default 0 |
| created_at | TIMESTAMPTZ | Default NOW() |
| updated_at | TIMESTAMPTZ | Default NOW() |

## TypeScript Interface und Methodendeklaration

Verwende folgende Definitionen:

```typescript
export interface Division {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  member_count: number;
  created_at: string;
  updated_at: string;
}
```

Implementiere die folgenden Methoden in `app/services/divisionService.ts`:

```typescript
export function getAllDivisions(): Promise<Division[]>;
export function getDivisionsSorted(): Promise<Division[]>;
export function filterDivisions(divisions: Division[], query: string): Division[];
```

- `getAllDivisions()`: Lädt alle Sparten aus der Datenbank.
- `getDivisionsSorted()`: Lädt alle Sparten und gibt sie alphabetisch nach Name sortiert zurück.
- `filterDivisions(divisions, query)`: Filtert eine Liste von Sparten nach einem Suchbegriff (case-insensitive, partial match im Namen).

## Ergebnis

Drei Funktionsmethoden in `app/services/divisionService.ts`, die Sparten laden, sortieren und filtern.

Die Tabelle `divisions` muss bereits existieren (siehe Prompt 6).
