import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { callBackend, ToolError } from "./client.js";

// stdout is the MCP channel on stdio. Never console.log here; use console.error for diagnostics.

const server = new McpServer({ name: "serviceforge-dispatch", version: "0.1.0" });

type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };

const ok = (data: unknown): ToolResult => ({
  content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
});

async function run(fn: () => Promise<unknown>): Promise<ToolResult> {
  try {
    return ok(await fn());
  } catch (err) {
    const message = err instanceof ToolError ? err.message : "unexpected server error";
    if (!(err instanceof ToolError)) console.error(err);
    return { content: [{ type: "text", text: message }], isError: true };
  }
}

const isoLocal = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/, "use ISO local date-time, e.g. 2026-12-02T14:00:00");

server.registerTool(
  "get_jobs",
  {
    title: "List jobs",
    description:
      "Use first when the dispatcher mentions a job (by customer or time) and you need its numeric id, window, assigned technician or status. " +
      "Returns all jobs. Read-only. Do not use it to check technician freedom (use get_technician_availability) or stock (use get_part_stock).",
    inputSchema: {},
  },
  async () => run(() => callBackend("/api/jobs"))
);

server.registerTool(
  "get_technician_availability",
  {
    title: "Check technician availability",
    description:
      "Use when the dispatcher asks whether a technician can take a job in a time window. Input is a numeric technicianId and an ISO start and end. " +
      "Applies ServiceForge's 45-minute travel buffer around the technician's other non-cancelled jobs, so 'available: false' can mean a job ends within 45 minutes of the window. " +
      "Read-only; it does not book anything. Get technician ids from the job list (technicianId field).",
    inputSchema: {
      technicianId: z.number().int().positive().describe("Numeric technician id, e.g. 1"),
      start: isoLocal.describe("Window start, ISO local date-time, e.g. 2026-12-02T14:00:00"),
      end: isoLocal.describe("Window end, ISO local date-time, after start"),
    },
  },
  async ({ technicianId, start, end }) =>
    run(() =>
      callBackend(
        `/api/technicians/${technicianId}/availability?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`
      )
    )
);

server.registerTool(
  "get_part_stock",
  {
    title: "Check part stock",
    description:
      "Use when the dispatcher asks whether a part can be committed to a job, or how many are left after existing reservations. " +
      "Input is a sku (for example CMP-CLUTCH), not a free-text name. If you only have a part name, call this with no sku to list every part with its sku and available quantity first. " +
      "Read-only. Returns quantityOnHand and available (on hand minus current reservations).",
    inputSchema: {
      sku: z.string().trim().min(1).optional().describe("Part sku, e.g. CMP-CLUTCH. Omit to list all parts."),
    },
  },
  async ({ sku }) => run(() => callBackend(sku ? `/api/parts/${encodeURIComponent(sku)}` : "/api/parts"))
);

server.registerTool(
  "reserve_part",
  {
    title: "Reserve a part for a job",
    description:
      "Use ONLY after the dispatcher has explicitly confirmed they want to hold stock for a specific job; this WRITES to ServiceForge. " +
      "Check get_part_stock first. Inputs: sku, numeric jobId of a SCHEDULED job, and quantity (whole number, at least 1). " +
      "Fails with an explanation if stock is insufficient, the sku or job is unknown, or the job is not scheduled. To undo a reservation use release_part (only after the dispatcher confirms).",
    inputSchema: {
      sku: z.string().trim().min(1).describe("Part sku, e.g. FLT-16"),
      jobId: z.number().int().positive().describe("Numeric job id of a scheduled job"),
      quantity: z.number().int().min(1).describe("How many units to hold, at least 1"),
    },
  },
  async ({ sku, jobId, quantity }) =>
    run(() =>
      callBackend(`/api/parts/${encodeURIComponent(sku)}/reservations`, {
        method: "POST",
        body: { jobId, quantity },
      })
    )
);

server.registerTool(
  "list_reservations",
  {
    title: "List part reservations",
    description:
      "Use when the dispatcher wants to see current part reservations, or you need a reservation id before release_part. " +
      "Optional filters: sku and numeric jobId. Returns id, sku, jobId and quantity for each reservation, in creation order. Read-only.",
    inputSchema: {
      sku: z.string().trim().min(1).optional().describe("Only reservations for this sku, e.g. FLT-16"),
      jobId: z.number().int().positive().optional().describe("Only reservations for this job id"),
    },
  },
  async ({ sku, jobId }) => {
    const qs: string[] = [];
    if (sku) qs.push(`sku=${encodeURIComponent(sku)}`);
    if (jobId !== undefined) qs.push(`jobId=${jobId}`);
    return run(() => callBackend(`/api/reservations${qs.length ? "?" + qs.join("&") : ""}`));
  }
);

server.registerTool(
  "release_part",
  {
    title: "Release a part reservation",
    description:
      "Use ONLY after the dispatcher has explicitly confirmed releasing that specific reservation; this WRITES to ServiceForge and requires explicit dispatcher confirmation. " +
      "Releases the whole reservation by numeric reservationId, so the held stock becomes available again. Find ids with list_reservations. " +
      "Returns the released reservation (sku, jobId, quantity returned). Fails with a not-found message if the id does not exist or was already released.",
    inputSchema: {
      reservationId: z.number().int().positive().describe("Numeric reservation id from list_reservations"),
    },
  },
  async ({ reservationId }) =>
    run(async () => {
      const r = (await callBackend(`/api/reservations/${reservationId}`, { method: "DELETE" })) as {
        id: number;
        sku: string;
        jobId: number;
        quantity: number;
      };
      return { released: true, ...r, message: `Released reservation ${r.id}: ${r.quantity} x ${r.sku} returned to available stock.` };
    })
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("serviceforge-dispatch MCP server running on stdio");
