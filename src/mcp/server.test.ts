import { beforeEach, describe, expect, it, vi } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

vi.mock("@/db/index", () => ({
  db: { query: { trips: { findFirst: vi.fn() } } },
}));

import { db } from "@/db/index";
import { createTripMcpServer } from "@/mcp/server";

const findFirst = vi.mocked(db.query.trips.findFirst);

const TOKEN = "123e4567-e89b-42d3-a456-426614174000";

function fixtureTrip() {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Summer in Kyoto (Demo)",
    description: "Temples and food markets",
    startDate: new Date("2026-07-10T00:00:00Z"),
    endDate: new Date("2026-07-12T00:00:00Z"),
    shareToken: TOKEN,
    isPublic: true,
    days: [
      {
        id: "day-1",
        date: new Date("2026-07-10T00:00:00Z"),
        position: 0,
        activities: [
          {
            id: "activity-1",
            name: "Fushimi Inari Taisha",
            description: "Torii gates",
            locationName: "Fushimi Inari, Kyoto",
            latitude: "34.9671",
            longitude: "135.7727",
            startTime: new Date("2026-07-10T09:00:00Z"),
            endTime: null,
            cost: "500",
            currency: "JPY",
            position: 0,
          },
        ],
      },
    ],
  };
}

async function connectClient() {
  const server = await createTripMcpServer();
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: "routely-mcp-test", version: "0.1.0" });
  await client.connect(clientTransport);
  return { client, server };
}

function firstText(result: unknown): string {
  if (typeof result !== "object" || result === null) throw new Error("Expected a result object");
  const content = (result as { content?: unknown }).content;
  if (!Array.isArray(content)) throw new Error("Expected a content array");
  const first = content[0] as { type?: unknown; text?: unknown } | undefined;
  if (!first || first.type !== "text" || typeof first.text !== "string") {
    throw new Error("Expected a text content block");
  }
  return first.text;
}

describe("routely-mcp server", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists exactly the get_trip tool with a share-token description", async () => {
    findFirst.mockResolvedValue(fixtureTrip() as never);
    const { client, server } = await connectClient();
    try {
      const tools = await client.listTools();
      expect(tools.tools.map((t) => t.name)).toEqual(["get_trip"]);
      expect(tools.tools[0]?.description).toContain("share token");
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("returns the trip as JSON text for a valid token", async () => {
    findFirst.mockResolvedValue(fixtureTrip() as never);
    const { client, server } = await connectClient();
    try {
      const result = await client.callTool({
        name: "get_trip",
        arguments: { shareToken: TOKEN },
      });
      expect(result.isError).toBeFalsy();
      const text = firstText(result);
      const parsed = JSON.parse(text) as { name: string; days: Array<{ date: string }> };
      expect(parsed.name).toBe("Summer in Kyoto (Demo)");
      expect(parsed.days[0]?.date).toBe("2026-07-10");
      expect(text).not.toContain(TOKEN);
      expect(text).not.toContain("11111111-1111-4111-8111-111111111111");
    } finally {
      await client.close();
      await server.close();
    }
  });

  it("returns a model-friendly error for an unknown token", async () => {
    findFirst.mockResolvedValue(undefined as never);
    const { client, server } = await connectClient();
    try {
      const result = await client.callTool({
        name: "get_trip",
        arguments: { shareToken: TOKEN },
      });
      expect(result.isError).toBe(true);
      expect(firstText(result)).toBe("Trip not found: check the share token");
    } finally {
      await client.close();
      await server.close();
    }
  });
});
