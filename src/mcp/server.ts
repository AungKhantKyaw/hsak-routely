import { existsSync, readFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

/** Load DATABASE_URL etc. from .env.local when run standalone via `npm run mcp`. */
function loadEnvLocal() {
  if (!existsSync(".env.local")) return;
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    const key = match?.[1];
    if (!key) continue;
    let value = match[2] ?? "";
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] ??= value;
  }
}

/**
 * Create the Routely MCP server with its read-only tools.
 * The query module is imported lazily so the DB pool is only created after
 * env loading (and never at module scope in tests that mock the DB).
 */
export async function createTripMcpServer(): Promise<McpServer> {
  const { executeGetTrip, getTripToolDefinition } = await import(
    "../server/tools/trip-tools"
  );

  const server = new McpServer({ name: "routely-mcp", version: "0.1.0" });

  server.registerTool(
    getTripToolDefinition.name,
    {
      title: getTripToolDefinition.title,
      description: getTripToolDefinition.description,
      inputSchema: getTripToolDefinition.inputSchema,
    },
    async ({ shareToken }) => {
      try {
        const result = await executeGetTrip({ shareToken });
        if (!result.ok) {
          return {
            isError: true,
            content: [{ type: "text" as const, text: "Trip not found: check the share token" }],
          };
        }
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result.trip, null, 2) }],
        };
      } catch {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: "Failed to load the trip. Try again in a moment; if it keeps failing, check the server logs.",
            },
          ],
        };
      }
    },
  );

  return server;
}

async function main() {
  loadEnvLocal();
  const server = await createTripMcpServer();
  await server.connect(new StdioServerTransport());
  // stdout is the MCP protocol channel — log to stderr only.
  console.error("routely-mcp listening on stdio");
}

if (process.argv[1]?.endsWith("server.ts")) {
  main().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : "routely-mcp failed to start");
    process.exit(1);
  });
}
