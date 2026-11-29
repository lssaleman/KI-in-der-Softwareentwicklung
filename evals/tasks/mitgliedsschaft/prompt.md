# Prompt 2: L – Mitgliedschaft (Erklärungsseite und Formular)

Erstelle eine Mitgliedschaftsseite mit einer übersichtlichen Erklärungsseite und einem dazugehörigen Anmeldeformular.

## Anforderungen

**1. Erklärungsseite**
- Erkläre verständlich, was eine Mitgliedschaft beinhaltet.
- Stelle die Vorteile und Bedingungen der Mitgliedschaft übersichtlich dar.
- Biete eine gut sichtbare Möglichkeit, zum Anmeldeformular zu gelangen.

**2. Mitgliedschaftsformular**
Das Formular soll folgende Felder enthalten:
- Vorname (Pflichtfeld)
- Nachname (Pflichtfeld)
- E-Mail-Adresse (Pflichtfeld)
- Mitgliedschaftstyp (Auswahlfeld)
- Zustimmung zu den Teilnahmebedingungen (Checkbox, Pflichtfeld)

**3. Formularvalidierung**
- Pflichtfelder müssen ausgefüllt sein.
- Die E-Mail-Adresse muss ein gültiges Format besitzen.
- Die Teilnahmebedingungen müssen akzeptiert werden.
- Bei ungültigen Eingaben sollen verständliche Fehlermeldungen angezeigt werden.
- Nach erfolgreicher Übermittlung soll eine Bestätigung erscheinen.
- Bei einem Übermittlungsfehler soll eine entsprechende Fehlermeldung angezeigt werden.

## Dateipfade

- **Validierungslogik:** `app/utils/membership.ts`
- **Seite:** `app/(routes)/mitgliedschaft/page.tsx`
- **Komponente:** `app/components/MitgliedschaftFormular.tsx`

## Methodendeklaration

Implementiere die Validierungsfunktion in `app/utils/membership.ts`:

```typescript
export interface MembershipFormData {
  firstName: string;
  lastName: string;
  email: string;
  membershipType: string;
  acceptedTerms: boolean;
}

export function validateMembershipForm(data: MembershipFormData): boolean;
```

Die Funktion soll `true` zurückgeben, wenn:
- Alle Pflichtfelder (firstName, lastName, email, membershipType) ausgefüllt sind
- Die E-Mail ein gültiges Format hat (enthält `@` und Domain)
- `acceptedTerms` den Wert `true` hat

## Acceptance Tests mit Vitest

Die Acceptance Tests prüfen die `validateMembershipForm`-Funktion.