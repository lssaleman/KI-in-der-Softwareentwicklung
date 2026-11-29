# Prompt 3: L – Eventseite (Supabase, Migration Files und Testdaten)

Erstelle eine Eventseite, die Events aus einer Supabase-Datenbank abruft und übersichtlich darstellt.

## Funktionale Anforderungen

- Die Eventseite zeigt alle verfügbaren Events aus Supabase an.
- Events werden übersichtlich als Karten dargestellt.
- Jede Karte zeigt Titel, Beschreibung, Datum, Uhrzeit und Veranstaltungsort.
- Ein Eventbild wird angezeigt, sofern eine Bild-URL vorhanden ist.
- Vergangene und zukünftige Events sollen erkennbar sein.
- Events können ausschließlich abgerufen werden. Erstellen, Bearbeiten und Löschen erfolgen direkt über die Datenbank.
- Ladezustände und Fehler beim Abrufen werden berücksichtigt.
- Bei einer leeren Eventliste wird ein entsprechender Hinweis angezeigt.

## Datenbankdefinition

Erstelle eine Supabase-Tabelle `events` mit folgender Struktur:

| Spalte | Datentyp | Eigenschaften |
|---|---|---|
| id | UUID | Primary Key, Default gen_random_uuid() |
| title | TEXT | NOT NULL |
| description | TEXT | NULL erlaubt |
| event_date | TIMESTAMPTZ | NOT NULL |
| location | TEXT | NOT NULL |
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
  event_date: string;
  location: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventService {
  getEvents(): Promise<Event[]>;
}
```

Implementiere `getEvents()` in `app/services/eventService.ts`, um alle Events aus Supabase abzurufen.

## Ergebnis

Eine funktionierende Eventseite mit Supabase-Anbindung, Datenbankmigration und Seed-Daten.

Die Eventverwaltung erfolgt ausschließlich direkt über Supabase. Die Anwendung bietet nur lesenden Zugriff.
