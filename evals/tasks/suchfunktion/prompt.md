# Prompt 5: S – Suchfunktion

Implementiere eine einfache Suchfunktion, die Suchbegriffe zusammen mit Navigationszielen speichert.

## Funktionale Anforderungen

- Suchbegriffe mit zugehörigem Ziel (URL/Pfad) speichern.
- Einträge nach Suchbegriff durchsuchen (case-insensitive, partial match).
- Einträge wieder entfernen.
- Bei Aktualisierung eines vorhandenen Suchbegriffs wird das Ziel überschrieben.

## TypeScript Interface und Methodendeklaration

Verwende folgende Definitionen:

```typescript
export interface SearchEntry {
  term: string;
  target: string;
}

export function addSearchEntry(entries: SearchEntry[], term: string, target: string): SearchEntry[];
export function removeSearchEntry(entries: SearchEntry[], term: string): SearchEntry[];
export function searchEntries(entries: SearchEntry[], query: string): SearchEntry[];
```

Implementiere die Funktionen in `app/utils/suche.ts`:

- `addSearchEntry`: Fügt einen neuen Eintrag hinzu. Wenn der `term` bereits existiert, wird das `target` aktualisiert.
- `removeSearchEntry`: Entfernt den Eintrag mit dem angegebenen `term`.
- `searchEntries`: Findet alle Einträge, bei denen `term` den `query` enthält (case-insensitive).

## Dateipfade

- **Logik:** `app/utils/suche.ts`

## Ergebnis

Drei Funktionsmethoden in `app/utils/suche.ts`, die Suchbegriffe verwalten und durchsuchen.
