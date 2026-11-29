import { describe, it, expect } from "vitest";
import {
  addSearchEntry,
  removeSearchEntry,
  searchEntries,
  SearchEntry,
} from "@/app/utils/suche";

describe("Suchfunktion", () => {
  describe("addSearchEntry", () => {
    it("fügt einen neuen Eintrag zur leeren Liste hinzu", () => {
      const entries: SearchEntry[] = [];
      const result = addSearchEntry(entries, "Training", "/training");

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({ term: "Training", target: "/training" });
    });

    it("fügt mehrere verschiedene Einträge hinzu", () => {
      let entries: SearchEntry[] = [];
      entries = addSearchEntry(entries, "Training", "/training");
      entries = addSearchEntry(entries, "Vorstand", "/vorstand");

      expect(entries).toHaveLength(2);
      expect(entries[0].term).toBe("Training");
      expect(entries[1].term).toBe("Vorstand");
    });

    it("aktualisiert das Target, wenn Term bereits existiert", () => {
      let entries: SearchEntry[] = [];
      entries = addSearchEntry(entries, "Training", "/training");
      entries = addSearchEntry(entries, "Training", "/neues-training");

      expect(entries).toHaveLength(1);
      expect(entries[0].target).toBe("/neues-training");
    });
  });

  describe("removeSearchEntry", () => {
    it("entfernt einen vorhandenen Eintrag", () => {
      let entries: SearchEntry[] = [];
      entries = addSearchEntry(entries, "Training", "/training");
      entries = addSearchEntry(entries, "Vorstand", "/vorstand");

      entries = removeSearchEntry(entries, "Training");

      expect(entries).toHaveLength(1);
      expect(entries[0].term).toBe("Vorstand");
    });

    it("gibt Liste unverändert zurück, wenn Term nicht vorhanden", () => {
      let entries: SearchEntry[] = [];
      entries = addSearchEntry(entries, "Training", "/training");

      const result = removeSearchEntry(entries, "NichtVorhanden");

      expect(result).toHaveLength(1);
      expect(result[0].term).toBe("Training");
    });

    it("gibt leere Liste zurück, wenn letzter Eintrag entfernt wird", () => {
      let entries: SearchEntry[] = [];
      entries = addSearchEntry(entries, "Training", "/training");

      const result = removeSearchEntry(entries, "Training");

      expect(result).toHaveLength(0);
    });

    it("funktioniert auf leerer Liste", () => {
      const entries: SearchEntry[] = [];
      const result = removeSearchEntry(entries, "Training");

      expect(result).toHaveLength(0);
    });
  });

  describe("searchEntries", () => {
    it("findet Einträge case-insensitive", () => {
      let entries: SearchEntry[] = [];
      entries = addSearchEntry(entries, "Training", "/training");
      entries = addSearchEntry(entries, "Vorstand", "/vorstand");

      const results = searchEntries(entries, "training");

      expect(results).toHaveLength(1);
      expect(results[0].term).toBe("Training");
    });

    it("findet Einträge mit Teilstring-Matching", () => {
      let entries: SearchEntry[] = [];
      entries = addSearchEntry(entries, "Jugendtraining", "/jugend");
      entries = addSearchEntry(entries, "Erwachsenentraining", "/erwachsene");
      entries = addSearchEntry(entries, "Vorstand", "/vorstand");

      const results = searchEntries(entries, "training");

      expect(results).toHaveLength(2);
      expect(results.map((e) => e.term)).toContain("Jugendtraining");
      expect(results.map((e) => e.term)).toContain("Erwachsenentraining");
    });

    it("gibt leeres Array zurück, wenn nichts gefunden wird", () => {
      let entries: SearchEntry[] = [];
      entries = addSearchEntry(entries, "Training", "/training");

      const results = searchEntries(entries, "vorstand");

      expect(results).toHaveLength(0);
    });

    it("funktioniert auf leerer Liste", () => {
      const entries: SearchEntry[] = [];
      const results = searchEntries(entries, "training");

      expect(results).toHaveLength(0);
    });

    it("findet Einträge auch bei großgeschriebenem Query", () => {
      let entries: SearchEntry[] = [];
      entries = addSearchEntry(entries, "training", "/training");

      const results = searchEntries(entries, "TRAINING");

      expect(results).toHaveLength(1);
      expect(results[0].term).toBe("training");
    });
  });
});
