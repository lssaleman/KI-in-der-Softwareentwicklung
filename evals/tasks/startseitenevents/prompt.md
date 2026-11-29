# Startseiten-Events aus Datenbank

Ersetze die hardgecodeten Events auf der Startseite durch Events aus der Supabase-Datenbank.

## Anforderungen

1. Supabase-Tabelle `events` mit Migration erstellen
2. Service-Funktionen zum Laden von Events
3. Events auf Startseite aus Datenbank laden
4. Nach Datum sortiert (neueste zuerst)
5. Nur zukünftige Events anzeigen

## Datenbank-Schema

Tabelle: `events`

| Spalte | Typ | Constraints |
|--------|-----|-------------|
| id | uuid | PRIMARY KEY DEFAULT gen_random_uuid() |
| title | text | NOT NULL |
| description | text | |
| date | date | NOT NULL |
| time | time | |
| location | text | |
| image_url | text | |
| created_at | timestamptz | DEFAULT NOW() |
| updated_at | timestamptz | DEFAULT NOW() |

## TypeScript Interface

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

export interface EventService {
  getUpcomingEvents(): Promise<Event[]>;
  getAllEvents(): Promise<Event[]>;
}
```

## Service-Funktionen

### getUpcomingEvents()
- Lädt nur Events mit Datum >= heute
- Sortiert nach Datum aufsteigend (nächste zuerst)
- Maximal 3 Events

### getAllEvents()
- Lädt alle Events
- Sortiert nach Datum aufsteigend

## Dateipfade

- Migration: `supabase/migrations/XXXXXX_create_events.sql`
- Service: `app/services/eventService.ts`
- Startseiten-Komponente: `app/components/Events.tsx`

## Akzeptanzkriterien

- [ ] Migration erstellt Tabelle `events`
- [ ] `getUpcomingEvents()` lädt nur zukünftige Events
- [ ] Events sind nach Datum sortiert
- [ ] Maximal 3 Events werden angezeigt
- [ ] Keine hardgecodeten Events mehr in der Komponente
- [ ] Error-Handling bei Datenbankfehlern
