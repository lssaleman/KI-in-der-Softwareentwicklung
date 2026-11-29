import { describe, it, expect, vi, beforeEach } from "vitest";
import { getBoardMembers } from "@/app/services/boardService";
import { supabase } from "@/lib/supabase/supabase";

vi.mock("../lib/supabase/supabase", () => ({
  supabase: {
    from: vi.fn(),
  },
}));

describe("BoardService – Acceptance Tests", () => {
  const mockMembers = [
    {
      id: "1",
      first_name: "Max",
      last_name: "Mustermann",
      position: "Vorsitzender",
      description: "Vorsitz des Vereins",
      image_url: null,
      email: "max@example.com",
      sort_order: 1,
      created_at: "2026-11-29T10:00:00Z",
      updated_at: "2026-11-29T10:00:00Z",
    },
    {
      id: "2",
      first_name: "Anna",
      last_name: "Musterfrau",
      position: "Schatzmeisterin",
      description: null,
      image_url: "https://example.com/anna.jpg",
      email: null,
      sort_order: 2,
      created_at: "2026-11-29T10:00:00Z",
      updated_at: "2026-11-29T10:00:00Z",
    },
  ];

  const mockOrder = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockReturnValue({
        order: mockOrder,
      }),
    } as any);
  });

  it("sollte alle Vorstandsmitglieder erfolgreich abrufen", async () => {
    mockOrder.mockResolvedValue({
      data: mockMembers,
      error: null,
    });

    const result = await getBoardMembers();

    expect(result).toEqual(mockMembers);
    expect(result).toHaveLength(2);
    expect(supabase.from).toHaveBeenCalledWith("board_members");
  });

  it("sollte die Vorstandsmitglieder nach sort_order sortieren", async () => {
    mockOrder.mockResolvedValue({
      data: mockMembers,
      error: null,
    });

    await getBoardMembers();

    expect(mockOrder).toHaveBeenCalledWith("sort_order", {
      ascending: true,
    });
  });

  it("sollte ein leeres Array zurückgeben, wenn keine Mitglieder vorhanden sind", async () => {
    mockOrder.mockResolvedValue({
      data: [],
      error: null,
    });

    const result = await getBoardMembers();

    expect(result).toEqual([]);
  });

  it("sollte alle erforderlichen Mitgliederdaten zurückgeben", async () => {
    mockOrder.mockResolvedValue({
      data: mockMembers,
      error: null,
    });

    const result = await getBoardMembers();

    expect(result[0]).toMatchObject({
      id: expect.any(String),
      first_name: expect.any(String),
      last_name: expect.any(String),
      position: expect.any(String),
      sort_order: expect.any(Number),
    });
  });

  it("sollte optionale Felder mit null unterstützen", async () => {
    mockOrder.mockResolvedValue({
      data: mockMembers,
      error: null,
    });

    const result = await getBoardMembers();

    expect(result[1].description).toBeNull();
    expect(result[1].email).toBeNull();
  });

  it("sollte Datenbankfehler korrekt weitergeben", async () => {
    mockOrder.mockResolvedValue({
      data: null,
      error: new Error("Database error"),
    });

    await expect(getBoardMembers()).rejects.toThrow("Database error");
  });
});
