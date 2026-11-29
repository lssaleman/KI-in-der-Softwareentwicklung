# Prompt 1: L – Startseiten-Events (Supabase, Migration Files und Testdaten)

Ersetze die hardgecodeten Events auf der Startseite durch Events aus einer Supabase-Datenbank.

## Funktionale Anforderungen

- Die Startseite zeigt zukünftige Events aus Supabase an.
- Maximal 3 Events werden angezeigt.
- Events werden nach Datum sortiert (nächste zuerst).
- Nur Events mit Datum >= heute werden angezeigt.
- Ladezustände und Fehler beim Abrufen werden berücksichtigt.
- Bei keiner zukünftigen Events wird ein entsprechender Hinweis angezeigt.

## Datenbankdefinition

Erstelle eine Supabase-Tabelle `events` mit folgender Struktur:

| Spalte | Datentyp | Eigenschaften |
|---|---|---|
| id | UUID | Primary Key, Default gen_random_uuid() |
| title | TEXT | NOT NULL |
| description | TEXT | NULL erlaubt |
| date | DATE | NOT NULL |
| time | TIME | NULL erlaubt |
| location | TEXT | NULL erlaubt |
| image_url | TEXT | NULL erlaubt |
| created_at | TIMESTAMPTZ | Default NOW() |
| updated_at | TIMESTAMPTZ | Default NOW() |

## Supabase Migration und Testdaten

- Erstelle eine SQL-Migration zur Erstellung der Tabelle `events`.
- Konfiguriere geeignete RLS Policies für den lesenden Zugriff.
- Erstelle eine `supabase/seed.sql` mit mindestens fünf Beispieldatensätzen.
- Die Testdaten sollen vergangene und zukünftige Events enthalten.
- Verwende feste UUIDs für reproduzierbare Testdaten.

## TypeScript Interface und Methodendeklaration

Verwende folgende Definitionen:

```typescript
export interface Event {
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
```

Implementiere die folgenden Methoden in `app/services/eventService.ts`:

```typescript
export function getUpcomingEvents(): Promise<Event[]>;
export function getAllEvents(): Promise<Event[]>;
```

- `getUpcomingEvents()`: Lädt nur Events mit Datum >= heute, sortiert nach Datum aufsteigend, maximal 3 Events.
- `getAllEvents()`: Lädt alle Events, sortiert nach Datum aufsteigend.

## Ergebnis

Eine funktionierende Event-Anzeige auf der Startseite mit Supabase-Anbindung, Datenbankmigration und Seed-Daten.

Die Verwaltung der Events erfolgt ausschließlich direkt über Supabase. Die Anwendung bietet nur lesenden Zugriff.
