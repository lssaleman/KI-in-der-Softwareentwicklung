import { describe, it, expect, vi, beforeEach } from "vitest";
import { getEvents } from "@/app/services/eventService";
import { supabase } from "@/lib/supabase/supabase";

vi.mock("@/lib/supabase/supabase", () => ({
  supabase: {
    from: vi.fn(),
  },
}));

describe("EventService – Acceptance Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sollte alle Events erfolgreich abrufen", async () => {
    const mockEvents = [
      {
        id: "1",
        title: "Sommerfest",
        description: "Unser jährliches Sommerfest",
        event_date: "2027-07-15T18:00:00Z",
        location: "Hannover",
        image_url: null,
        created_at: "2026-11-29T10:00:00Z",
        updated_at: "2026-11-29T10:00:00Z",
      },
    ];

    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockResolvedValue({
        data: mockEvents,
        error: null,
      }),
    } as any);

    const result = await getEvents();

    expect(result).toEqual(mockEvents);
    expect(result).toHaveLength(1);
  });

  it("sollte ein leeres Array zurückgeben, wenn keine Events vorhanden sind", async () => {
    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockResolvedValue({
        data: [],
        error: null,
      }),
    } as any);

    const result = await getEvents();

    expect(result).toEqual([]);
  });

  it("sollte einen Fehler bei fehlgeschlagener Datenbankabfrage behandeln", async () => {
    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockResolvedValue({
        data: null,
        error: new Error("Database error"),
      }),
    } as any);

    await expect(getEvents()).rejects.toThrow("Database error");
  });

  it("sollte die Events mit allen erforderlichen Feldern zurückgeben", async () => {
    const mockEvents = [
      {
        id: "1",
        title: "Workshop",
        description: "Ein Workshop",
        event_date: "2027-05-10T12:00:00Z",
        location: "Berlin",
        image_url: null,
        created_at: "2026-11-29T10:00:00Z",
        updated_at: "2026-11-29T10:00:00Z",
      },
    ];

    vi.mocked(supabase.from).mockReturnValue({
      select: vi.fn().mockResolvedValue({
        data: mockEvents,
        error: null,
      }),
    } as any);

    const result = await getEvents();

    expect(result[0]).toHaveProperty("id");
    expect(result[0]).toHaveProperty("title");
    expect(result[0]).toHaveProperty("description");
    expect(result[0]).toHaveProperty("event_date");
    expect(result[0]).toHaveProperty("location");
    expect(result[0]).toHaveProperty("image_url");
  });

  it("sollte die Events aus der Tabelle events abrufen", async () => {
    const selectMock = vi.fn().mockResolvedValue({
      data: [],
      error: null,
    });

    vi.mocked(supabase.from).mockReturnValue({
      select: selectMock,
    } as any);

    await getEvents();

    expect(supabase.from).toHaveBeenCalledWith("events");
    expect(selectMock).toHaveBeenCalledWith("*");
  });
});

// Migration Validation
describe("Eventseite Migration Validation", () => {
  it("sollte mindestens eine Migration-Datei für die events-Tabelle erstellen", () => {
    const { readdirSync, existsSync, readFileSync } = require("node:fs");
    const { join } = require("node:path");
    const migrationsDir = join(process.cwd(), "supabase", "migrations");
    
    expect(existsSync(migrationsDir)).toBe(true);
    
    const files = readdirSync(migrationsDir);
    const eventMigrations = files.filter((file: string) => {
      if (!file.endsWith(".sql")) return false;
      const content = readFileSync(join(migrationsDir, file), "utf-8");
      return content.toLowerCase().includes("create table") && 
             content.toLowerCase().includes("events");
    });
    
    expect(eventMigrations.length).toBeGreaterThan(0);
  });

  it("sollte eine seed.sql Datei mit mindestens 5 Beispieldatensätzen erstellen", () => {
    const { existsSync, readFileSync } = require("node:fs");
    const { join } = require("node:path");
    const seedFile = join(process.cwd(), "supabase", "seed.sql");
    
    expect(existsSync(seedFile)).toBe(true);
    
    const seedContent = readFileSync(seedFile, "utf-8");
    const lowerContent = seedContent.toLowerCase();
    
    expect(lowerContent).toContain("insert");
    expect(lowerContent).toContain("events");
    
    const matches = seedContent.match(/INSERT INTO.*events/gi);
    expect(matches).toBeTruthy();
    expect(matches!.length).toBeGreaterThanOrEqual(5);
  });
});
