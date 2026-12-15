import { tool } from "ai";
import {
  boundGetTripInputSchema,
  getTripInputSchema,
  type GetTripInput,
} from "@/lib/validators";
import {
  getTripByShareToken,
  type GetTripByShareTokenResult,
  type McpTrip,
} from "../queries/get-trip-by-share-token";

export const GET_TRIP_TOOL_NAME = "get_trip";
export const GET_TRIP_TOOL_TITLE = "Get trip itinerary";
export const GET_TRIP_TOOL_DESCRIPTION =
  "Get a shared trip's summary, days and activities by its public share token. " +
  "Read-only: returns the same information shown on the public share page (trip name, " +
  "dates, description, and each day's activities with times, places and costs). " +
  "Use this to answer questions about what is planned, when, and what it costs.";

/**
 * The single source of truth for the get_trip tool: name, description, Zod
 * input schema and execute function. Consumed by the MCP server
 * (src/mcp/server.ts) and, in bound form, by the trip chat route — adapters
 * map the discriminated result to their own response formats.
 */
export const getTripToolDefinition = {
  name: GET_TRIP_TOOL_NAME,
  title: GET_TRIP_TOOL_TITLE,
  description: GET_TRIP_TOOL_DESCRIPTION,
  inputSchema: getTripInputSchema,
} as const;

export async function executeGetTrip(
  input: GetTripInput,
): Promise<GetTripByShareTokenResult> {
  return getTripByShareToken(input.shareToken);
}

/**
 * Chat variant of get_trip with the trip already bound server-side: the
 * model's tool call takes no arguments, so it cannot choose (or leak) which
 * trip to read. Execution returns the resolved trip captured at bind time.
 */
export function createBoundGetTripTool(trip: McpTrip) {
  return tool({
    description:
      `${GET_TRIP_TOOL_DESCRIPTION} The trip is already selected by the server — ` +
      "call this tool with no arguments to fetch its full itinerary before answering.",
    inputSchema: boundGetTripInputSchema,
    execute: async () => trip,
  });
}
