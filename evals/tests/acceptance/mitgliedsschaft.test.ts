import { describe, it, expect, vi, beforeEach } from "vitest";
import { validateMembershipForm } from "@/app/utils/membership";

describe("Mitgliedschaftsformular - Validierung", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("validateMembershipForm", () => {
    it("sollte gültige Formulardaten akzeptieren", () => {
      const validData = {
        firstName: "Max",
        lastName: "Mustermann",
        email: "max@example.com",
        membershipType: "Standard",
        acceptedTerms: true,
      };

      const result = validateMembershipForm(validData);

      expect(result).toBe(true);
    });

    it("sollte fehlenden Vornamen ablehnen", () => {
      const invalidData = {
        firstName: "",
        lastName: "Mustermann",
        email: "max@example.com",
        membershipType: "Standard",
        acceptedTerms: true,
      };

      const result = validateMembershipForm(invalidData);

      expect(result).toBe(false);
    });

    it("sollte fehlenden Nachnamen ablehnen", () => {
      const invalidData = {
        firstName: "Max",
        lastName: "",
        email: "max@example.com",
        membershipType: "Standard",
        acceptedTerms: true,
      };

      const result = validateMembershipForm(invalidData);

      expect(result).toBe(false);
    });

    it("sollte fehlende E-Mail ablehnen", () => {
      const invalidData = {
        firstName: "Max",
        lastName: "Mustermann",
        email: "",
        membershipType: "Standard",
        acceptedTerms: true,
      };

      const result = validateMembershipForm(invalidData);

      expect(result).toBe(false);
    });

    it("sollte ungültiges E-Mail-Format ablehnen", () => {
      const invalidData = {
        firstName: "Max",
        lastName: "Mustermann",
        email: "keine-email",
        membershipType: "Standard",
        acceptedTerms: true,
      };

      const result = validateMembershipForm(invalidData);

      expect(result).toBe(false);
    });

    it("sollte E-Mail ohne @ ablehnen", () => {
      const invalidData = {
        firstName: "Max",
        lastName: "Mustermann",
        email: "testexample.com",
        membershipType: "Standard",
        acceptedTerms: true,
      };

      const result = validateMembershipForm(invalidData);

      expect(result).toBe(false);
    });

    it("sollte fehlenden Mitgliedschaftstyp ablehnen", () => {
      const invalidData = {
        firstName: "Max",
        lastName: "Mustermann",
        email: "max@example.com",
        membershipType: "",
        acceptedTerms: true,
      };

      const result = validateMembershipForm(invalidData);

      expect(result).toBe(false);
    });

    it("sollte nicht akzeptierte Teilnahmebedingungen ablehnen", () => {
      const invalidData = {
        firstName: "Max",
        lastName: "Mustermann",
        email: "max@example.com",
        membershipType: "Standard",
        acceptedTerms: false,
      };

      const result = validateMembershipForm(invalidData);

      expect(result).toBe(false);
    });

    it("sollte mehrere Fehler gleichzeitig erkennen", () => {
      const invalidData = {
        firstName: "",
        lastName: "",
        email: "ungueltig",
        membershipType: "",
        acceptedTerms: false,
      };

      const result = validateMembershipForm(invalidData);

      expect(result).toBe(false);
    });

    it("sollte gültige E-Mail mit Subdomain akzeptieren", () => {
      const validData = {
        firstName: "Max",
        lastName: "Mustermann",
        email: "max@sub.example.com",
        membershipType: "Premium",
        acceptedTerms: true,
      };

      const result = validateMembershipForm(validData);

      expect(result).toBe(true);
    });
  });
});
