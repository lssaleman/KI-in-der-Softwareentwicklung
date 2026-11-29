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

## Methodendeklarationen

Implementiere die folgenden Methoden:

```typescript
interface MembershipFormData {
  firstName: string;
  lastName: string;
  email: string;
  membershipType: string;
  acceptedTerms: boolean;
}

interface MembershipForm {
  render(): void;
  validate(data: MembershipFormData): boolean;
  submit(data: MembershipFormData): Promise<void>;
  showSuccessMessage(): void;
  showErrorMessage(message: string): void;
}
```

## Acceptance Tests mit Vitest

Erstelle Acceptance Tests mit Vitest, die das tatsächliche Verhalten des Mitgliedschaftsformulars überprüfen.

Folgende Tests müssen enthalten sein:

1. Die Mitgliedschaftsseite wird korrekt angezeigt.
2. Das Formular wird mit allen erforderlichen Feldern angezeigt.
3. Fehlende Pflichtfelder werden erkannt.
4. Ungültige E-Mail-Adressen werden abgelehnt.
5. Eine nicht akzeptierte Teilnahmebedingung verhindert das Absenden.
6. Gültige Formulardaten können erfolgreich