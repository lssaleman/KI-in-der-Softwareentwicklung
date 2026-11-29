import { describe, it, expect, vi, beforeEach } from "vitest";
import { getDivisions } from "@/app/services/divisionService";
import { supabase } from "@/lib/supabase/supabase";

vi.mock("@/lib/supabase/supabase", () => ({
  supabase: {
    from: vi.fn(),
  },
}));

describe("Sparten Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lädt alle Sparten aus der Datenbank", async () => {
    const mockDivisions = [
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
        name: "Tennis",
        description: "Tennisabteilung",
        image_url: null,
        member_count: 80,
        created_at: "2024-01-01T00:00:00Z",
        updated_at: "2024-01-01T00:00:00Z",
      },
    ];

    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockResolvedValue({
        data: mockDivisions,
        error: null,
      }),
    } as any);

    const result = await getDivisions();

    expect(result).toEqual(mockDivisions);
    expect(result).toHaveLength(2);
  });

  it("sortiert Sparten alphabetisch nach Name", async () => {
    const mockDivisions = [
      {
        id: "1",
        name: "Tennis",
        description: null,
        image_url: null,
        member_count: 80,
        created_at: "2024-01-01T00:00:00Z",
        updated_at: "2024-01-01T00:00:00Z",
      },
      {
        id: "2",
        name: "Fußball",
        description: null,
        image_url: null,
        member_count: 150,
        created_at: "2024-01-01T00:00:00Z",
        updated_at: "2024-01-01T00:00:00Z",
      },
    ];

    const mockOrder = vi.fn().mockResolvedValue({
      data: [mockDivisions[1], mockDivisions[0]], // Fußball vor Tennis
      error: null,
    });

    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockReturnValue({
        order: mockOrder,
      }),
    } as any);

    await getDivisions();

    expect(mockOrder).toHaveBeenCalledWith("name", { ascending: true });
  });

  it("gibt leeres Array zurück wenn keine Sparten vorhanden", async () => {
    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockResolvedValue({
        data: [],
        error: null,
      }),
    } as any);

    const result = await getDivisions();

    expect(result).toEqual([]);
  });

  it("wirft Error bei Datenbankfehler", async () => {
    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockResolvedValue({
        data: null,
        error: { message: "Connection failed" },
      }),
    } as any);

    await expect(getDivisions()).rejects.toThrow();
  });

  it("fragt divisions-Tabelle ab", async () => {
    const mockSelect = vi.fn().mockResolvedValue({
      data: [],
      error: null,
    });

    vi.mocked(supabase.from).mockReturnValue({
      select: mockSelect,
    } as any);

    await getDivisions();

    expect(supabase.from).toHaveBeenCalledWith("divisions");
    expect(mockSelect).toHaveBeenCalled();
  });
});
