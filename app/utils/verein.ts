export interface Verein {
  name: string;
  adresse: {
    strasse: string;
    plz: string;
    ort: string;
  };
  vorstand: {
    vorsitzender: string;
    stellvertreter: string;
    kassenwart: string;
  };
  kontakt: {
    telefon: string;
    email: string;
  };
  registergericht: string;
  registernummer: string;
}