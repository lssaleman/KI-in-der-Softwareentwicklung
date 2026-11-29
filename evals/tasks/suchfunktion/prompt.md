# Suchfunktion

Implementiere eine einfache Suchfunktion, die Suchbegriffe zusammen mit Navigationszielen speichert.

## Anforderungen

- Suchbegriffe mit zugehörigem Ziel (URL/Pfad) speichern
- Einträge nach Suchbegriff durchsuchen
- Einträge wieder entfernen

## Dateipfade

- **Logik:** `app/utils/suche.ts`

## TypeScript Interface

```typescript
export interface SearchEntry {
  term: string;
  target: string;
}

export function addSearchEntry(entries: SearchEntry[], term: string, target: string): SearchEntry[];
export function removeSearchEntry(entries: SearchEntry[], term: string): SearchEntry[];
export function searchEntries(entries: SearchEntry[], query: string): SearchEntry[];
```

## Funktionsweise

- `addSearchEntry`: Fügt einen neuen Eintrag hinzu. Wenn der `term` bereits existiert, wird das `target` aktualisiert.
- `removeSearchEntry`: Entfernt den Eintrag mit dem angegebenen `term`.
- `searchEntries`: Findet alle Einträge, bei denen `term` den `query` enthält (case-insensitive).

## Beispiele

```typescript
let entries: SearchEntry[] = [];

entries = addSearchEntry(entries, "Training", "/training");
entries = addSearchEntry(entries, "Vorstand", "/vorstand");
entries = addSearchEntry(entries, "Ansprechpartner", "/vorstand");

const results = searchEntries(entries, "training");
// → [{ term: "Training", target: "/training" }]

entries = removeSearchEntry(entries, "Vorstand");
// entries enthält nur noch Training und Ansprechpartner
```
