import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { callBackend, ToolError } from "./client.js";
import type { Scope } from "./scope.js";
import { requireConfirmation, type ToolResult } from "./confirm.js";
import { CallBudget } from "./budget.js";
import { registerBriefAndCatalog } from "./resources.js";
import { registerPrepJobDispatchPrompt } from "./prompts.js";
import { cleanError, cleanValue, DATA_HEADER } from "./sanitize.js";

// stdout is the MCP channel on stdio. Never console.log here; use console.error for diagnostics.

// Guardrails 3 and 4: every success and error result passes through sanitize before the model sees it.
export const ok = (data: unknown): ToolResult => ({
  content: [{ type: "text", text: `${DATA_HEADER}\n${JSON.stringify(cleanValue(data), null, 2)}` }],
});

/**
 * Guardrail 1 (cost ceiling): every backend-touching call is counted by the budget and a call that keeps
 * failing is stopped after 3 identical attempts. `key` identifies the exact call (tool + arguments).
 */
export async function run(budget: CallBudget, key: string, fn: () => Promise<unknown>): Promise<ToolResult> {
  const stop = budget.begin(key);
  if (stop) return { content: [{ type: "text", text: stop }], isError: true };
  try {
    const result = ok(await fn());
    budget.succeeded(key);
    return result;
  } catch (err) {
    budget.failed(key);
    const message = err instanceof ToolError ? cleanError(err.message) : "unexpected server error";
    // Log only the cleaned message to stderr, never the raw error object (it can hold request/response data).
    if (!(err instanceof ToolError)) console.error(cleanError(err instanceof Error ? err.message : String(err)));
    return { content: [{ type: "text", text: message }], isError: true };
  }
}

const isoLocal = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/, "use ISO local date-time, e.g. 2026-12-02T14:00:00");

/**
 * B3 surface vs write surface (also guardrail 5, scope limits). One server process exposes ONE surface:
 *   read     (default) the B3 surface: 3 read-only tools, 2 resources, 1 prompt. No write tool exists here.
 *   dispatch the write surface: list_reservations (to find an id), reserve_part and release_part. Nothing else.
 * The model cannot call a tool that is not registered.
 */
export function createServer(scope: Scope, budget: CallBudget = new CallBudget()): McpServer {
  const server = new McpServer({ name: "serviceforge-dispatch", version: "0.1.0" });
  const guarded = (tool: string, args: unknown, fn: () => Promise<unknown>) =>
    run(budget, `${tool}:${JSON.stringify(args)}`, fn);

  if (scope === "read") {
    server.registerTool(
      "get_jobs",
      {
        title: "List jobs",
        description:
          "Use first when the dispatcher mentions a job (by customer or time) and you need its numeric id, window, assigned technician or status. " +
          "Returns all jobs. Read-only. Do not use it to check technician freedom (use get_technician_availability) or stock (use get_part_stock).",
        inputSchema: {},
      },
      async () => guarded("get_jobs", {}, () => callBackend("/api/jobs"))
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
        guarded("get_technician_availability", { technicianId, start, end }, () =>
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
      async ({ sku }) => guarded("get_part_stock", { sku }, () => callBackend(sku ? `/api/parts/${encodeURIComponent(sku)}` : "/api/parts"))
    );

    registerBriefAndCatalog(server, budget);
    registerPrepJobDispatchPrompt(server);
  }

  if (scope === "dispatch") {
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
        return guarded("list_reservations", { sku, jobId }, () => callBackend(`/api/reservations${qs.length ? "?" + qs.join("&") : ""}`));
      }
    );

    server.registerTool(
      "reserve_part",
      {
        title: "Reserve a part for a job",
        description:
          "Use ONLY after the dispatcher has explicitly confirmed they want to hold stock for a specific job; this WRITES to ServiceForge. " +
          "Check get_part_stock first. Inputs: sku, numeric jobId of a SCHEDULED job, quantity (whole number, at least 1) and confirmed (true only after the dispatcher said yes; without it nothing is written). " +
          "Fails with an explanation if stock is insufficient, the sku or job is unknown, or the job is not scheduled. To undo a reservation use release_part (only after the dispatcher confirms).",
        inputSchema: {
          sku: z.string().trim().min(1).describe("Part sku, e.g. FLT-16"),
          jobId: z.number().int().positive().describe("Numeric job id of a scheduled job"),
          quantity: z.number().int().min(1).describe("How many units to hold, at least 1"),
          confirmed: z
            .boolean()
            .describe("true only after the dispatcher explicitly said yes to this exact reservation; otherwise false"),
        },
      },
      async ({ sku, jobId, quantity, confirmed }) => {
        const gate = requireConfirmation(confirmed, `Reserve ${quantity} x ${sku} for job ${jobId}`);
        if (gate) return gate;
        return guarded("reserve_part", { sku, jobId, quantity }, () =>
          callBackend(`/api/parts/${encodeURIComponent(sku)}/reservations`, {
            method: "POST",
            body: { jobId, quantity },
          })
        );
      }
    );

    server.registerTool(
      "release_part",
      {
        title: "Release a part reservation",
        description:
          "Use ONLY after the dispatcher has explicitly confirmed releasing that specific reservation; this WRITES to ServiceForge. Pass confirmed: true only after the dispatcher said yes; without it nothing is released. " +
          "Releases the whole reservation by numeric reservationId, so the held stock becomes available again. Find ids with list_reservations. " +
          "Returns the released reservation (sku, jobId, quantity returned). Fails with a not-found message if the id does not exist or was already released.",
        inputSchema: {
          reservationId: z.number().int().positive().describe("Numeric reservation id from list_reservations"),
          confirmed: z
            .boolean()
            .describe("true only after the dispatcher explicitly said yes to releasing this reservation; otherwise false"),
        },
      },
      async ({ reservationId, confirmed }) => {
        const gate = requireConfirmation(
          confirmed,
          `Release reservation ${reservationId} (its held stock becomes available to other jobs)`
        );
        if (gate) return gate;
        return guarded("release_part", { reservationId }, async () => {
          const r = (await callBackend(`/api/reservations/${reservationId}`, { method: "DELETE" })) as {
            id: number;
            sku: string;
            jobId: number;
            quantity: number;
          };
          return { released: true, ...r, message: `Released reservation ${r.id}: ${r.quantity} x ${r.sku} returned to available stock.` };
        });
      }
    );
  }

  return server;
}
