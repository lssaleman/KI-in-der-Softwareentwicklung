# Prompt 4: L – Vorstandsseite (Supabase, Migration Files und Testdaten)

Erstelle eine Vorstandsseite, die alle aktuellen Vorstandsmitglieder aus einer Supabase-Datenbank abruft und übersichtlich darstellt.

## Funktionale Anforderungen

- Die Vorstandsseite zeigt alle aktuellen Vorstandsmitglieder aus Supabase an.
- Die Mitglieder werden übersichtlich als Karten dargestellt.
- Jede Karte zeigt Vorname, Nachname, Position und ein Profilbild.
- Optional können eine kurze Beschreibung und Kontaktdaten angezeigt werden.
- Die Vorstandsmitglieder sollen nach ihrer Position oder einer festgelegten Reihenfolge sortiert werden.
- Ist kein Profilbild vorhanden, soll ein Platzhalter angezeigt werden.
- Ladezustände und Fehler beim Abrufen werden berücksichtigt.
- Bei einer leeren Mitgliederliste wird ein entsprechender Hinweis angezeigt.
- Die Anwendung bietet ausschließlich lesenden Zugriff. Erstellen, Bearbeiten und Löschen erfolgen direkt über die Supabase-Datenbank.

## Datenbankdefinition

Erstelle eine Supabase-Tabelle `board_members` mit folgender Struktur:

| Spalte | Datentyp | Eigenschaften |
|---|---|---|
| id | UUID | Primary Key, Default gen_random_uuid() |
| first_name | TEXT | NOT NULL |
| last_name | TEXT | NOT NULL |
| position | TEXT | NOT NULL |
| description | TEXT | NULL erlaubt |
| image_url | TEXT | NULL erlaubt |
| email | TEXT | NULL erlaubt |
| sort_order | INTEGER | Default 0 |
| created_at | TIMESTAMPTZ | Default NOW() |
| updated_at | TIMESTAMPTZ | Default NOW() |

## Supabase Migration und Testdaten

- Erstelle eine SQL-Migration zur Erstellung der Tabelle `board_members`.
- Konfiguriere geeignete RLS Policies für den lesenden Zugriff.
- Erstelle eine `supabase/seed.sql` mit mindestens fünf Beispieldatensätzen.
- Die Testdaten sollen unterschiedliche Vorstandspositionen enthalten.
- Verwende feste UUIDs für reproduzierbare Testdaten.
- Berücksichtige eine sinnvolle Sortierung über `sort_order`.

## TypeScript Interface und Methodendeklaration

Verwende folgende Definitionen:

```typescript
export interface BoardMember {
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

export interface BoardService {
  getBoardMembers(): Promise<BoardMember[]>;
}
```

Implementiere `getBoardMembers()` in `app/services/boardService.ts`, um alle Vorstandsmitglieder aus Supabase abzurufen und nach `sort_order` aufsteigend zu sortieren.

## Ergebnis

Eine funktionierende Vorstandsseite mit Supabase-Anbindung, Datenbankmigration und Seed-Daten.

Die Verwaltung der Vorstandsmitglieder erfolgt ausschließlich direkt über Supabase. Die Anwendung bietet nur lesenden Zugriff.
