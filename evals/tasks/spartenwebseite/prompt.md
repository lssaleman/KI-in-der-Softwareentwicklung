# Task: Spartenseite mit Datenbankzugriff

Erstelle eine Spartenseite, die alle Abteilungen/Sparten des Vereins aus einer Supabase-Datenbank lädt und anzeigt.

## Anforderungen

1. Supabase-Tabelle `divisions` erstellen (Migration)
2. TypeScript-Interface für Sparten-Daten
3. Service-Funktion zum Laden aller Sparten
4. React-Komponente zur Anzeige der Spartenliste

## Datenbank-Schema

Tabelle: `divisions`

| Spalte | Typ | Constraints |
|--------|-----|-------------|
| id | uuid | PRIMARY KEY DEFAULT gen_random_uuid() |
| name | text | NOT NULL |
| description | text | |
| image_url | text | |
| member_count | integer | DEFAULT 0 |
| created_at | timestamptz | DEFAULT NOW() |
| updated_at | timestamptz | DEFAULT NOW() |

## TypeScript-Interface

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

## Service-Interface

```typescript
export interface DivisionService {
  getDivisions(): Promise<Division[]>;
}
```

## Implementierung

Erstelle folgende Dateien:

1. `supabase/migrations/XXXXXX_create_divisions.sql` - Migration für Tabelle
2. `app/services/divisionService.ts` - Service mit `getDivisions()`
3. `app/(routes)/sparten/page.tsx` - Seite
4. `app/components/DivisionList.tsx` - Anzeige-Komponente

### Service-Funktion

```typescript
export async function getDivisions(): Promise<Division[]> {
  // Lade alle Sparten aus Supabase
  // Sortiere alphabetisch nach Name
  // Wirf Error bei Datenbankfehler
}
```

## Akzeptanzkriterien

- [ ] Migration erstellt Tabelle `divisions`
- [ ] Service-Funktion `getDivisions()` existiert in `app/services/divisionService.ts`
- [ ] Funktion lädt Daten aus `divisions`-Tabelle
- [ ] Ergebnisse sind nach Name sortiert
- [ ] Bei DB-Fehler wird Error geworfen
- [ ] Seite zeigt alle Sparten an
