# Spartensortierung und Filter

Implementiere eine Funktion, die alle Sparten aus der Datenbank lädt, alphabetisch nach Name sortiert und nach einem Suchbegriff filtert.

## Anforderungen

- Alle Sparten aus Supabase-Tabelle `divisions` laden
- Ergebnis alphabetisch nach Name sortieren (ascending)
- Optionale Filterung nach Name (case-insensitive, partial match)
- Error-Handling bei Datenbankfehlern

## Dateipfade

- Service: `app/services/divisionService.ts`
- Daten: Supabase-Tabelle `divisions`

## TypeScript Interface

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
  getAllDivisions(): Promise<Division[]>;
  getDivisionsSorted(): Promise<Division[]>;
  filterDivisions(divisions: Division[], query: string): Division[];
}
```

## Funktionen

### getAllDivisions()
Lädt alle Sparten aus der Datenbank.

### getDivisionsSorted()
Lädt alle Sparten und gibt sie alphabetisch nach Name sortiert zurück.

### filterDivisions(divisions, query)
Filtert eine Liste von Sparten nach einem Suchbegriff (case-insensitive, partial match im Namen).

## Akzeptanzkriterien

- [ ] Alle Sparten werden geladen
- [ ] Ergebnis ist alphabetisch nach Name sortiert
- [ ] Filterung funktioniert case-insensitive
- [ ] Filterung findet partial matches
- [ ] Leerer Filter gibt alle Sparten zurück
- [ ] Error bei Datenbankfehler wird geworfen
