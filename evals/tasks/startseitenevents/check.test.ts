import { describe, it, expect, vi, beforeEach } from "vitest";
import { getUpcomingEvents, getAllEvents, Event } from "@/app/services/eventService";
import { supabase } from "@/lib/supabase/supabase";

vi.mock("@/lib/supabase/supabase", () => ({
  supabase: {
    from: vi.fn(),
  },
}));

describe("Event Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getUpcomingEvents", () => {
    it("lädt nur zukünftige Events aus der Datenbank", async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);

      const mockEvents: Event[] = [
        {
          id: "1",
          title: "Zukünftiges Event",
          description: "Beschreibung",
          date: futureDate.toISOString().split("T")[0],
          time: "18:00:00",
          location: "Ort",
          image_url: null,
          created_at: "2024-01-01T00:00:00Z",
          updated_at: "2024-01-01T00:00:00Z",
        },
      ];

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          gte: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({
              data: mockEvents,
              error: null,
            }),
          }),
        }),
      } as any);

      const result = await getUpcomingEvents();

      expect(result).toEqual(mockEvents);
    });

    it("sortiert Events nach Datum aufsteigend", async () => {
      const futureDate1 = new Date();
      futureDate1.setDate(futureDate1.getDate() + 1);
      const futureDate2 = new Date();
      futureDate2.setDate(futureDate2.getDate() + 7);

      const mockEvents: Event[] = [
        {
          id: "1",
          title: "Event 1",
          description: null,
          date: futureDate1.toISOString().split("T")[0],
          time: null,
          location: null,
          image_url: null,
          created_at: "2024-01-01T00:00:00Z",
          updated_at: "2024-01-01T00:00:00Z",
        },
        {
          id: "2",
          title: "Event 2",
          description: null,
          date: futureDate2.toISOString().split("T")[0],
          time: null,
          location: null,
          image_url: null,
          created_at: "2024-01-01T00:00:00Z",
          updated_at: "2024-01-01T00:00:00Z",
        },
      ];

      const mockOrder = vi.fn().mockResolvedValue({
        data: mockEvents,
        error: null,
      });

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          gte: vi.fn().mockReturnValue({
            order: mockOrder,
          }),
        }),
      } as any);

      await getUpcomingEvents();

      expect(mockOrder).toHaveBeenCalledWith("date", { ascending: true });
    });

    it("gibt maximal 3 Events zurück", async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 1);

      const mockEvents: Event[] = [
        {
          id: "1",
          title: "Event 1",
          description: null,
          date: futureDate.toISOString().split("T")[0],
          time: null,
          location: null,
          image_url: null,
          created_at: "2024-01-01T00:00:00Z",
          updated_at: "2024-01-01T00:00:00Z",
        },
      ];

      const mockLimit = vi.fn().mockResolvedValue({
        data: mockEvents,
        error: null,
      });

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          gte: vi.fn().mockReturnValue({
            order: vi.fn().mockReturnValue({
              limit: mockLimit,
            }),
          }),
        }),
      } as any);

      await getUpcomingEvents();

      expect(mockLimit).toHaveBeenCalledWith(3);
    });

    it("gibt leeres Array zurück wenn keine zukünftigen Events", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          gte: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({
              data: [],
              error: null,
            }),
          }),
        }),
      } as any);

      const result = await getUpcomingEvents();

      expect(result).toEqual([]);
    });

    it("wirft Error bei Datenbankfehler", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          gte: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({
              data: null,
              error: { message: "Database error" },
            }),
          }),
        }),
      } as any);

      await expect(getUpcomingEvents()).rejects.toThrow();
    });

    it("fragt events-Tabelle ab", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          gte: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({
              data: [],
              error: null,
            }),
          }),
        }),
      } as any);

      await getUpcomingEvents();

      expect(supabase.from).toHaveBeenCalledWith("events");
    });
  });

  describe("getAllEvents", () => {
    it("lädt alle Events aus der Datenbank", async () => {
      const mockEvents: Event[] = [
        {
          id: "1",
          title: "Event 1",
          description: null,
          date: "2024-01-01",
          time: null,
          location: null,
          image_url: null,
          created_at: "2024-01-01T00:00:00Z",
          updated_at: "2024-01-01T00:00:00Z",
        },
      ];

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({
            data: mockEvents,
            error: null,
          }),
        }),
      } as any);

      const result = await getAllEvents();

      expect(result).toEqual(mockEvents);
    });

    it("sortiert alle Events nach Datum", async () => {
      const mockOrder = vi.fn().mockResolvedValue({
        data: [],
        error: null,
      });

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: mockOrder,
        }),
      } as any);

      await getAllEvents();

      expect(mockOrder).toHaveBeenCalledWith("date", { ascending: true });
    });

    it("gibt leeres Array zurück wenn keine Events", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({
            data: [],
            error: null,
          }),
        }),
      } as any);

      const result = await getAllEvents();

      expect(result).toEqual([]);
    });

    it("wirft Error bei Datenbankfehler", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({
            data: null,
            error: { message: "Error" },
          }),
        }),
      } as any);

      await expect(getAllEvents()).rejects.toThrow();
    });
  });
});

// Migration Validation
describe("Startseiten-Events Migration Validation", () => {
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
