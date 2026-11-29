import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getAllDivisions,
  getDivisionsSorted,
  filterDivisions,
  Division,
} from "@/app/services/divisionService";
import { supabase } from "@/lib/supabase/supabase";

vi.mock("@/lib/supabase/supabase", () => ({
  supabase: {
    from: vi.fn(),
  },
}));

const mockDivisions: Division[] = [
  {
    id: "3",
    name: "Tennis",
    description: "Tennisabteilung",
    image_url: null,
    member_count: 80,
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "1",
    name: "Fußball",
    description: "Fußballabteilung",
    image_url: "/images/fussball.jpg",
    member_count: 150,
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "2",
    name: "Basketball",
    description: null,
    image_url: "/images/basketball.jpg",
    member_count: 60,
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
];

describe("Spartensortierung und Filter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getAllDivisions", () => {
    it("lädt alle Sparten aus der Datenbank", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockResolvedValue({
          data: mockDivisions,
          error: null,
        }),
      } as any);

      const result = await getAllDivisions();

      expect(result).toEqual(mockDivisions);
      expect(result).toHaveLength(3);
    });

    it("gibt leeres Array zurück wenn keine Sparten vorhanden", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockResolvedValue({
          data: [],
          error: null,
        }),
      } as any);

      const result = await getAllDivisions();

      expect(result).toEqual([]);
    });

    it("wirft Error bei Datenbankfehler", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockResolvedValue({
          data: null,
          error: { message: "Database error" },
        }),
      } as any);

      await expect(getAllDivisions()).rejects.toThrow();
    });

    it("fragt divisions-Tabelle ab", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockResolvedValue({
          data: [],
          error: null,
        }),
      } as any);

      await getAllDivisions();

      expect(supabase.from).toHaveBeenCalledWith("divisions");
    });
  });

  describe("getDivisionsSorted", () => {
    it("gibt Sparten alphabetisch nach Name sortiert zurück", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockResolvedValue({
          data: mockDivisions,
          error: null,
        }),
      } as any);

      const result = await getDivisionsSorted();

      expect(result[0].name).toBe("Basketball");
      expect(result[1].name).toBe("Fußball");
      expect(result[2].name).toBe("Tennis");
    });

    it("sortiert unabhängig von der ursprünglichen Reihenfolge", async () => {
      const shuffledDivisions = [mockDivisions[2], mockDivisions[0], mockDivisions[1]];

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockResolvedValue({
          data: shuffledDivisions,
          error: null,
        }),
      } as any);

      const result = await getDivisionsSorted();

      expect(result.map((d) => d.name)).toEqual(["Basketball", "Fußball", "Tennis"]);
    });

    it("gibt leeres Array zurück bei keiner Division", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockResolvedValue({
          data: [],
          error: null,
        }),
      } as any);

      const result = await getDivisionsSorted();

      expect(result).toEqual([]);
    });
  });

  describe("filterDivisions", () => {
    it("filtert nach Name case-insensitive", () => {
      const result = filterDivisions(mockDivisions, "fußball");

      expect(result).toHaveLength(1);
      expect(result[0].name).toBe("Fußball");
    });

    it("findet partial matches", () => {
      const result = filterDivisions(mockDivisions, "ball");

      expect(result).toHaveLength(2);
      expect(result.map((d) => d.name)).toContain("Fußball");
      expect(result.map((d) => d.name)).toContain("Basketball");
    });

    it("gibt alle zurück bei leerem Query", () => {
      const result = filterDivisions(mockDivisions, "");

      expect(result).toHaveLength(3);
    });

    it("gibt leeres Array zurück bei keinem Match", () => {
      const result = filterDivisions(mockDivisions, "Schwimmen");

      expect(result).toHaveLength(0);
    });

    it("filtert case-insensitive mit Großbuchstaben", () => {
      const result = filterDivisions(mockDivisions, "TENNIS");

      expect(result).toHaveLength(1);
      expect(result[0].name).toBe("Tennis");
    });

    it("funktioniert mit leerer Divisions-Liste", () => {
      const result = filterDivisions([], "test");

      expect(result).toHaveLength(0);
    });
  });
});
