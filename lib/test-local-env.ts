//ausführbar mit npm run test-local-env

import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";

const REACHABLE_ERROR_CODES: readonly string[] = ["PGRST205", "42P01"];
const PROBE_TABLE = "_connection_test";

export interface ConnectionResult {
  ok: boolean;
  error?: string;
}

export function isReachableError(error: PostgrestError | null): boolean {
  if (error === null) {
    return true;
  }
  return REACHABLE_ERROR_CODES.includes(error.code);
}

export async function checkConnection(client: SupabaseClient): Promise<ConnectionResult> {
  try {
    const { error } = await client.from(PROBE_TABLE).select("*").limit(1);
    if (error === null || isReachableError(error)) {
      return { ok: true };
    }
    return { ok: false, error: error.message };
  } catch (error: unknown) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function loadLocalEnv(root: string): void {
  const file = path.join(root, ".env.local");
  if (!existsSync(file)) {
    throw new Error(".env.local fehlt. Bitte .env.example nach .env.local kopieren und ausfüllen.");
  }
  process.loadEnvFile(file);
}

export async function main(root: string = process.cwd()): Promise<number> {
  try {
    loadLocalEnv(root);
  } catch (error: unknown) {
    console.error(`Verbindungsprüfung fehlgeschlagen: ${describeError(error)}`);
    return 1;
  }

  try {
    const { supabase } = await import("./supabase.ts");
    const result = await checkConnection(supabase);
    if (result.ok) {
      console.log("Supabase-Verbindung erfolgreich.");
      return 0;
    }
    console.error(`Supabase-Verbindung fehlgeschlagen: ${result.error ?? "unbekannter Fehler"}`);
    return 1;
  } catch (error: unknown) {
    console.error(`Supabase-Verbindung fehlgeschlagen: ${describeError(error)}`);
    return 1;
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main();
}