# Prompt 7: M – Sponsoren-Rotation

Implementiere eine automatische Rotation für die Sponsorenanzeige, da aktuell zu viele Sponsoren gleichzeitig nebeneinander angezeigt werden.

## Funktionale Anforderungen

- Maximal 3 Sponsoren gleichzeitig anzeigen, responsiv angepasst.
- Sponsoren automatisch und gleichmäßig mit fließenden Übergängen rotieren lassen.
- Nach dem letzten Sponsor wieder von vorne beginnen.
- Bei wenigen Sponsoren keine Rotation durchführen.
- Rotation bei Mouseover oder Interaktion pausieren und fortsetzen.
- Bestehende Sponsor-Daten und Verknüpfungen erhalten.
- Barrierefreiheit und Performance berücksichtigen.

## TypeScript Interface und Methodendeklaration

Verwende folgende Definitionen:

```typescript
export interface Sponsor {
  name: string;
  logo: string;
  website: string;
}
```

Implementiere die folgenden Methoden in `app/utils/sponsoren.ts`:

```typescript
export function getVisibleSponsors(sponsors: Sponsor[], visibleCount: number, currentIndex: number): Sponsor[];
export function rotateSponsors(currentIndex: number, totalSponsors: number, visibleCount: number): number;
export function shouldRotateSponsors(totalSponsors: number, visibleCount: number): boolean;
export function startSponsorRotation(callback: () => void, interval: number): ReturnType<typeof setInterval>;
export function stopSponsorRotation(timer: ReturnType<typeof setInterval>): void;
export function pauseSponsorRotation(): void;
export function resumeSponsorRotation(): void;
```

## Dateipfade

- **Sponsor-Daten:** `lib/data/sponsoren.ts`
- **Logik und Typ `Sponsor`:** `app/utils/sponsoren.ts`
- **Zu erweiternde Komponente:** `app/components/SponsorenListe.tsx`

## Ergebnis

Eine funktionierende Sponsoren-Rotation mit den oben genannten Funktionen.

Die bestehende Sponsor-Logik und Datenstruktur wird nicht beeinträchtigt.
