import type { Plugin } from "@opencode-ai/plugin"

// Trifft ".env", "/pfad/.env", ".env.local", ".env.production" ...
// Trifft NICHT: "process.env", ".environment", ".envrc"
const ENV_PATTERN = /(?<![\w])\.env(?![A-Za-z0-9_])/i

// Unkritische Vorlagen dürfen gelesen werden
const ENV_ALLOWED = /\.env\.(example|sample|template|dist)(?![A-Za-z0-9_])/i

// Wildcards in Bash, die auf .env matchen könnten: .e*  .en?  .env*  .[e]nv
const BASH_WILDCARD = /(?<![\w])\.(e|en|env)?[*?\[]|(?<![\w])\.\[e\]nv/i

// Tools, die Pfade / Muster als Argument bekommen
const PATH_TOOLS = new Set(["read", "edit", "write", "patch", "multiedit", "list", "glob", "grep"])

function touchesEnv(value: unknown): boolean {
  if (typeof value === "string") {
    // Erlaubte Vorlagen vorher entfernen, dann prüfen
    return ENV_PATTERN.test(value.replace(new RegExp(ENV_ALLOWED, "gi"), ""))
  }
  if (Array.isArray(value)) return value.some(touchesEnv)
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).some(touchesEnv)
  }
  return false
}

export const EnvGuard: Plugin = async () => {
  return {
    "tool.execute.before": async (input, output) => {
      const tool = input.tool
      const args = output.args ?? {}

      if (tool === "bash") {
        const cmd = String(args.command ?? "")
        if (touchesEnv(cmd) || BASH_WILDCARD.test(cmd)) {
          throw new Error("Zugriff blockiert: Bash-Befehle dürfen keine .env-Dateien ansprechen.")
        }
        return
      }

      // Datei-Tools und alle übrigen Tools (z. B. MCP): Argumente generisch prüfen
      if (touchesEnv(args)) {
        const kind = PATH_TOOLS.has(tool) ? "" : " (externes/MCP-Tool)"
        throw new Error(`Zugriff blockiert: Das Tool "${tool}"${kind} darf keine .env-Dateien verwenden.`)
      }
    },
  }
}