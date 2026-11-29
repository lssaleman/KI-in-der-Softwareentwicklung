# Prompt 6: M – Spartenseite (Supabase, Migration Files und Testdaten)

Erstelle eine Spartenseite, die alle Abteilungen/Sparten des Vereins aus einer Supabase-Datenbank abruft und übersichtlich darstellt.

## Funktionale Anforderungen

- Die Spartenseite zeigt alle Sparten aus Supabase an.
- Jede Sparte zeigt Name, Beschreibung und Mitgliederzahl.
- Optional kann ein Bild angezeigt werden.
- Ladezustände und Fehler beim Abrufen werden berücksichtigt.
- Bei einer leeren Spartenliste wird ein entsprechender Hinweis angezeigt.
- Die Anwendung bietet ausschließlich lesenden Zugriff.

## Datenbankdefinition

Erstelle eine Supabase-Tabelle `divisions` mit folgender Struktur:

| Spalte | Datentyp | Eigenschaften |
|---|---|---|
| id | UUID | Primary Key, Default gen_random_uuid() |
| name | TEXT | NOT NULL |
| description | TEXT | NULL erlaubt |
| image_url | TEXT | NULL erlaubt |
| member_count | INTEGER | Default 0 |
| created_at | TIMESTAMPTZ | Default NOW() |
| updated_at | TIMESTAMPTZ | Default NOW() |

## Supabase Migration und Testdaten

- Erstelle eine SQL-Migration zur Erstellung der Tabelle `divisions`.
- Konfiguriere geeignete RLS Policies für den lesenden Zugriff.
- Erstelle eine `supabase/seed.sql` mit mindestens fünf Beispieldatensätzen.
- Die Testdaten sollen unterschiedliche Sportarten enthalten.
- Verwende feste UUIDs für reproduzierbare Testdaten.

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

export interface DivisionService {
  getDivisions(): Promise<Division[]>;
}
```

Implementiere `getDivisions()` in `app/services/divisionService.ts`, um alle Sparten aus Supabase abzurufen und alphabetisch nach `name` aufsteigend zu sortieren.

## Ergebnis

Eine funktionierende Spartenseite mit Supabase-Anbindung, Datenbankmigration und Seed-Daten.

Die Verwaltung der Sparten erfolgt ausschließlich direkt über Supabase. Die Anwendung bietet nur lesenden Zugriff.
